import Link from 'next/link'
import { FileText, Film, FolderArchive, ImageIcon, Video } from 'lucide-react'
import { redirect } from 'next/navigation'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'

const tabs = [
  { id: 'documents', title: 'Documents', description: 'Images, PDFs and documents from your posts', icon: FileText },
  { id: 'videos', title: 'Videos', description: 'Your uploaded videos and videos from your posts', icon: Video },
  { id: 'recordings', title: 'Recordings', description: 'Your saved stream recordings', icon: Film },
] as const

type Category = typeof tabs[number]['id']
type Asset = { id: string; title: string; url: string | null; createdAt: Date; image?: boolean }

async function loadAssets(userId: string, category: Category): Promise<Asset[]> {
  if (category === 'recordings') {
    return prisma.recording.findMany({
      where: { uploadedBy: userId }, orderBy: { createdAt: 'desc' },
      select: { id: true, title: true, url: true, createdAt: true },
    })
  }

  const attachments = await prisma.media.findMany({
    where: { post: { authorId: userId }, url: { not: null } },
    select: { id: true, url: true, contentType: true, createdAt: true },
    orderBy: { createdAt: 'desc' },
  })

  const files = attachments.flatMap(file => {
    const path = file.url?.split(/[?#]/)[0] ?? ''
    const type = file.contentType?.toLowerCase() ?? ''
    const image = type.startsWith('image/') || /\.(png|jpe?g|webp|gif|avif|heic|bmp|tiff?)$/i.test(path)
    const video = type.startsWith('video/') || /\.(mp4|webm|mov|m4v|ogv)$/i.test(path)
    const document = type === 'application/pdf' || /\.(pdf|docx?|xlsx?|pptx?|txt|csv|rtf|odt)$/i.test(path)
      || /word|spreadsheet|presentation|excel|powerpoint/.test(type) || type.startsWith('text/')
    if (category === 'videos' ? !video : video || (!image && !document)) return []
    return [{ ...file, image, title: path.split('/').pop() || (image ? 'Post image' : video ? 'Post video' : 'Post document') }]
  })
  if (category === 'documents') return files

  const uploads = await prisma.video.findMany({
    where: { userId }, orderBy: { createdAt: 'desc' },
    select: { id: true, title: true, videoUrl: true, createdAt: true },
  })
  const uploaded = uploads.map(video => ({ ...video, title: video.title || 'Untitled video', url: video.videoUrl }))
  const seen = new Set(uploaded.map(video => video.url))
  return [...uploaded, ...files.filter(file => !seen.has(file.url ?? ''))]
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
}

function safeUrl(url: string | null) {
  if (!url || /[\\\s]/.test(url)) return null
  return /^https?:\/\//i.test(url) || /^\/(?!\/)/.test(url) ? url : null
}

export default async function MediaLibraryPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab } = await searchParams
  const active = tabs.find(item => item.id === tab) ?? tabs[0]
  const userId = (await auth())?.user?.id
  if (!userId) redirect('/auth/signin?callbackUrl=' + encodeURIComponent('/media-library?tab=' + active.id))

  const assets = await loadAssets(userId, active.id).catch(error => {
    console.error('Could not load media library', error)
    return null
  })
  const Icon = active.icon

  return (
    <main className="mx-auto grid w-full max-w-[1128px] gap-4 px-4 lg:grid-cols-[220px_minmax(0,1fr)]">
      <nav aria-label="Media categories" className="self-start rounded-xl border border-slate-200 bg-white">
        <h2 className="border-b border-slate-100 px-4 py-3 text-sm font-semibold text-slate-900">Media Library</h2>
        <div className="grid grid-cols-3 gap-1 p-2 lg:grid-cols-1">
          {tabs.map(({ id, title, icon: TabIcon }) => (
            <Link key={id} href={'/media-library?tab=' + id} aria-current={id === active.id ? 'page' : undefined}
              className={'flex min-w-0 flex-col items-center justify-center gap-2 rounded-lg px-2 py-2.5 text-xs font-semibold transition sm:text-sm lg:flex-row lg:justify-start lg:px-3 ' +
                (id === active.id ? 'bg-blue-50 text-[#0a66c2]' : 'text-slate-600 hover:bg-slate-50')}>
              <TabIcon size={17} aria-hidden="true" />{title}
            </Link>
          ))}
        </div>
      </nav>
      <div className="min-w-0 space-y-5">
      <header className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
        <div className="rounded-xl bg-[#0a66c2] p-3 text-white"><FolderArchive aria-hidden="true" /></div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">Media Library</h1>
          <p className="mt-1 text-sm text-slate-600">Your documents, videos and recordings.</p>
        </div>
      </header>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="text-lg font-bold text-slate-900">{active.title}</h2>
        <p className="mt-1 text-sm text-slate-600">{active.description}</p>
        {assets === null ? (
          <p role="alert" className="mt-5 text-sm text-red-700">Could not load your files. Refresh to try again.</p>
        ) : assets.length === 0 ? (
          <div className="mt-5 rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-10 text-center text-sm text-slate-600">
            <Icon className="mx-auto mb-3 text-[#0a66c2]" aria-hidden="true" />
            No {active.title.toLowerCase()} yet.
          </div>
        ) : (
          <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {assets.map(asset => {
              const url = safeUrl(asset.url)
              const FileIcon = asset.image ? ImageIcon : Icon
              return (
                <li key={asset.id} className="overflow-hidden rounded-xl border border-slate-200">
                  {asset.image && url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={url} alt="" loading="lazy" className="aspect-video w-full bg-slate-50 object-cover" />
                  ) : <div className="grid aspect-video place-items-center bg-blue-50 text-[#0a66c2]"><FileIcon size={32} aria-hidden="true" /></div>}
                  <div className="p-4">
                    <p className="truncate font-semibold text-slate-900" title={asset.title}>{asset.title}</p>
                    <time className="text-xs text-slate-500" dateTime={asset.createdAt.toISOString()}>
                      {asset.createdAt.toLocaleDateString('en-IN', { dateStyle: 'medium', timeZone: 'Asia/Kolkata' })}
                    </time>
                    {url && <a href={url} target="_blank" rel="noopener noreferrer" aria-label={'Open ' + asset.title}
                      className="mt-3 block text-sm font-semibold text-[#0a66c2] hover:underline">Open</a>}
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>
      </div>
    </main>
  )
}
