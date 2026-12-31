import { auth } from '@/auth'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Header } from '@/components/Header'
import CourseLiveStreamClient from './CourseLiveStreamClient'
import { isLiveStreamingEnabled } from '@/lib/feature-flags'

interface Props {
  params: {
    courseId: string
  }
}

export default async function CourseLiveStreamPage({ params }: Props) {
  const session = await auth()

  if (!session) {
    redirect('/auth/signin')
  }

  if (!isLiveStreamingEnabled()) {
    return (
      <main className="bg-gray-900 min-h-screen">
        
        <div className="pt-24 px-6">
          <div className="max-w-2xl mx-auto bg-gray-800 border border-gray-700 rounded-xl p-8 text-center">
            <h1 className="text-2xl font-semibold text-white mb-3">Live streaming is disabled</h1>
            <p className="text-gray-300 mb-6">
              Enable it with the LIVE_STREAMING_ENABLED environment flag.
            </p>
            <Link
              href={`/courses/${params.courseId}`}
              className="inline-flex items-center justify-center px-5 py-2.5 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700 transition"
            >
              Back to course
            </Link>
          </div>
        </div>
      </main>
    )
  }

  return (
    <main className="bg-gray-900 min-h-screen">
      <Header />
      <div className="pt-16">
        <CourseLiveStreamClient courseId={params.courseId} />
      </div>
    </main>
  )
}
