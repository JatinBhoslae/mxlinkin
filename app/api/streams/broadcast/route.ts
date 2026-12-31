import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { NextResponse } from 'next/server'
import { randomInt } from 'node:crypto'
import { RtcRole, RtcTokenBuilder } from 'agora-token'

export const runtime = 'nodejs'

type Peer = { owner: string; offer: string; answer?: string; seen: number }
type Room = { owner: string; title: string; description: string; cover: boolean; public: boolean; seen: number; peers: Map<string, Peer> }
const state = globalThis as typeof globalThis & {
  mxBroadcastRooms?: Map<string, Room>
  mxBroadcastStarting?: Set<string>
}
const rooms = state.mxBroadcastRooms ??= new Map<string, Room>()
const starting = state.mxBroadcastStarting ??= new Set<string>()
// Browsers can throttle timers when the host opens the viewer in another tab.
const heartbeatGraceMs = 120_000
const publisherUid = 1
const validAgoraUid = (uid: unknown): uid is number =>
  typeof uid === 'number' && Number.isSafeInteger(uid) && uid > 0 && uid < 2 ** 31
const agoraCredentials = () => {
  const appId = process.env.AGORA_APP_ID?.trim() || process.env.AGORA_ID?.trim()
  const certificate = process.env.AGORA_APP_CERTIFICATE?.trim() || process.env.AGORA_CERTIFICATE?.trim()
  return appId && certificate && /^[\da-f]{32}$/i.test(appId) && /^[\da-f]{32}$/i.test(certificate)
    ? { appId, certificate }
    : null
}

export async function GET(request: Request) {
  if (!(await auth())?.user?.id) return new Response(null, { status: 401 })
  const id = new URL(request.url).searchParams.get('cover')
  const room = id ? rooms.get(id) : undefined
  if (!id || !room || Date.now() - room.seen > heartbeatGraceMs) return new Response(null, { status: 404 })
  const record = await prisma.browserBroadcast.findUnique({
    where: { id }, select: { coverImage: true, coverMimeType: true },
  })
  if (!record?.coverImage || !record.coverMimeType) return new Response(null, { status: 404 })
  return new Response(Uint8Array.from(record.coverImage), {
    headers: { 'Content-Type': record.coverMimeType, 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' },
  })
}

export async function POST(request: Request) {
  const user = (await auth())?.user?.id
  if (!user) return new Response(null, { status: 401 })
  const body = await request.json().catch(() => null)
  if (!body || typeof body !== 'object') return new Response(null, { status: 400 })
  const now = Date.now()
  for (const [id, room] of rooms) {
    if (now - room.seen > heartbeatGraceMs) rooms.delete(id)
  }
  if (body.action === 'list') {
    return NextResponse.json({ broadcasts: [...rooms].filter(([, room]) => room.public && room.owner !== user)
      .map(([id, room]) => ({ id, title: room.title, hasCover: room.cover })) })
  }
  if (['start', 'start-scheduled', 'resume', 'agora-join'].includes(body.action) && !agoraCredentials()) {
    return NextResponse.json({ error: 'Agora credentials are missing or invalid.' }, { status: 503 })
  }
  if (body.action === 'start' || body.action === 'schedule') {
    const scheduled = body.action === 'schedule'
    const scheduledFor = new Date(typeof body.startDate === 'string' ? body.startDate : '')
    const scheduledEnd = new Date(typeof body.endDate === 'string' ? body.endDate : '')
    if (scheduled && !(scheduledEnd.getTime() > scheduledFor.getTime() && scheduledFor.getTime() > now)) {
      return NextResponse.json({ error: 'Choose a future start time and an end time after it.' }, { status: 400 })
    }
    if (typeof body.title !== 'string' || !body.title.trim() || body.title.length > 100) {
      return new Response(null, { status: 400 })
    }
    if (!scheduled && (rooms.size + starting.size >= 100 || starting.has(user) || [...rooms.values()].some(room => room.owner === user))) {
      return new Response(null, { status: 409 })
    }
    if (typeof body.description !== 'string' || body.description.length > 2000) return new Response(null, { status: 400 })
    let coverImage: Uint8Array<ArrayBuffer> | null = null
    let coverMimeType: string | null = null
    if (body.coverImage != null) {
      if (typeof body.coverImage !== 'string' || body.coverImage.length > 2_796_240) return new Response(null, { status: 400 })
      const match = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(body.coverImage)
      if (!match) return new Response(null, { status: 400 })
      coverImage = Uint8Array.from(Buffer.from(match[2], 'base64'))
      if (coverImage.length > 2 * 1024 * 1024) return new Response(null, { status: 400 })
      coverMimeType = match[1]
    }
    const id = crypto.randomUUID()
    const title = body.title.trim()
    const description = body.description.trim()
    const isPublic = body.visibility === 'public'
    if (!scheduled) starting.add(user)
    try {
      await prisma.$executeRaw`
        INSERT INTO "BrowserBroadcast"
          ("id", "broadcasterId", "title", "description", "coverImage", "coverMimeType", "isPublic", "scheduledFor", "scheduledEnd", "startedAt")
        VALUES (${id}::uuid, ${user}::uuid, ${title}, ${description}, ${coverImage}, ${coverMimeType}, ${isPublic},
          ${scheduled ? scheduledFor : null}, ${scheduled ? scheduledEnd : null}, ${scheduled ? null : new Date()})
      `
      if (!scheduled) rooms.set(id, { owner: user, title, description, cover: !!coverImage, public: isPublic, seen: Date.now(), peers: new Map() })
    } catch (error) {
      console.error('Unable to save broadcast details', error)
      return NextResponse.json({ error: 'Unable to save broadcast details.' }, { status: 500 })
    } finally {
      if (!scheduled) starting.delete(user)
    }
    return NextResponse.json({ id })
  }
  if (body.action === 'start-scheduled') {
    if (typeof body.id !== 'string' || !/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(body.id)) return new Response(null, { status: 400 })
    if (rooms.size + starting.size >= 100 || starting.has(user) || [...rooms.values()].some(room => room.owner === user)) return new Response(null, { status: 409 })
    starting.add(user)
    try {
      const [item] = await prisma.$queryRaw<Array<{
        id: string; title: string; description: string; isPublic: boolean; coverMimeType: string | null;
      }>>`
        UPDATE "BrowserBroadcast" SET "startedAt" = NOW() AT TIME ZONE 'UTC'
        WHERE "id" = ${body.id}::uuid AND "broadcasterId" = ${user}::uuid
          AND "scheduledFor" IS NOT NULL AND "startedAt" IS NULL
        RETURNING "id", "title", "description", "isPublic", "coverMimeType"
      `
      if (!item) return NextResponse.json({ error: 'This scheduled stream is unavailable.' }, { status: 404 })
      rooms.set(item.id, { owner: user, title: item.title, description: item.description, cover: !!item.coverMimeType, public: item.isPublic, seen: Date.now(), peers: new Map() })
      return NextResponse.json({ id: item.id })
    } finally {
      starting.delete(user)
    }
  }
  const room = rooms.get(body.id)
  if (!room) return new Response(null, { status: 404 })
  if (body.action === 'agora-join') {
    const credentials = agoraCredentials()
    if (!credentials) {
      return NextResponse.json({ error: 'Agora credentials are missing or invalid.' }, { status: 503 })
    }
    const { appId, certificate } = credentials
    const host = body.host === true
    if (host && room.owner !== user) return new Response(null, { status: 403 })
    // Agora disconnects an existing client if another client joins with its UID.
    if (!host && body.uid === publisherUid) return new Response(null, { status: 400 })
    const uid = host ? publisherUid : validAgoraUid(body.uid) ? body.uid : randomInt(publisherUid + 1, 2 ** 31)
    const token = RtcTokenBuilder.buildTokenWithUid(
      appId, certificate, body.id, uid, host ? RtcRole.PUBLISHER : RtcRole.SUBSCRIBER, 3600, 3600,
    )
    return NextResponse.json({
      appId, uid, token, publisherUid, isOwner: room.owner === user,
      title: room.title, description: room.description, cover: room.cover,
    }, { headers: { 'Cache-Control': 'no-store' } })
  }
  if (body.action === 'agora-audience' || body.action === 'agora-leave') {
    if (!validAgoraUid(body.uid) || body.uid === publisherUid) return new Response(null, { status: 400 })
    const key = `agora:${user}:${body.uid}`
    if (body.action === 'agora-audience') room.peers.set(key, { owner: user, offer: '', seen: now })
    else room.peers.delete(key)
    return NextResponse.json({})
  }
  for (const [id, peer] of room.peers) {
    if (now - peer.seen > heartbeatGraceMs) room.peers.delete(id)
  }
  if (['host', 'answer', 'end', 'resume'].includes(body.action)) {
    if (room.owner !== user) return new Response(null, { status: 403 })
    if (body.action === 'end') {
      rooms.delete(body.id)
      return NextResponse.json({})
    }
    room.seen = now
    if (body.action === 'resume') return NextResponse.json({})
    if (body.action === 'host') return NextResponse.json({ peers: [...room.peers].map(([id, peer]) => ({ id, offer: peer.offer })) })
    const peer = room.peers.get(body.peer)
    if (!peer || typeof body.sdp !== 'string' || body.sdp.length > 65536) return new Response(null, { status: 400 })
    peer.answer = body.sdp
    return NextResponse.json({})
  }
  if (body.action === 'offer') {
    if (room.owner === user) {
      return NextResponse.json({ error: 'You are hosting this broadcast. Open the link using a different viewer account.' }, { status: 403 })
    }
    if (typeof body.sdp !== 'string' || body.sdp.length > 65536) return new Response(null, { status: 400 })
    if (room.peers.size >= 8) return new Response(null, { status: 409 })
    const peer = crypto.randomUUID()
    room.peers.set(peer, { owner: user, offer: body.sdp, seen: now })
    return NextResponse.json({ peer, title: room.title, description: room.description, cover: room.cover })
  }
  const peer = room.peers.get(body.peer)
  if (!peer) return new Response(null, { status: 410 })
  if (peer.owner !== user) return new Response(null, { status: 403 })
  if (body.action === 'leave') room.peers.delete(body.peer)
  else if (body.action === 'watch') {
    peer.seen = now
    return NextResponse.json({ answer: peer.answer })
  } else return new Response(null, { status: 400 })
  return NextResponse.json({})
}
