import { Server as NetServer, Socket } from 'net'
import { NextApiResponse } from 'next'
import { Server as SocketIOServer } from 'socket.io'

export type NextApiResponseServerIO = NextApiResponse & {
  socket: Socket & {
    server: NetServer & {
      io: SocketIOServer
    }
  }
}

export interface ServerToClientEvents {
  'new-notification': (notification: any) => void
  'new-message': (message: any) => void
  'message-read': (data: { messageId: string; userId: string }) => void
  'user-typing': (data: { userId: string; userName: string }) => void
  'user-stopped-typing': (data: { userId: string }) => void
  'connection-request': (data: any) => void
  'connection-accepted': (data: any) => void
  'post-reaction': (data: { postId: string; userId: string; type: string }) => void
  'post-comment': (data: { postId: string; comment: any }) => void
}

export interface ClientToServerEvents {
  join: (userId: string) => void
  leave: (userId: string) => void
  typing: (data: { conversationId: string; userId: string; userName: string }) => void
  'stop-typing': (data: { conversationId: string; userId: string }) => void
  'join-conversation': (conversationId: string) => void
  'leave-conversation': (conversationId: string) => void
}
