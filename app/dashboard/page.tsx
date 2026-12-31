import { auth } from '@/auth'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { PremiumIcon } from '@/components/PremiumIcon'

export default async function DashboardPage() {
  const session = await auth()

  if (!session?.user?.id) {
    redirect('/auth/signin')
  }

  const suggestedConnections = [
    { id: '1', name: 'Sarah Johnson', headline: 'Senior Product Manager at Google', image: null },
    { id: '2', name: 'Michael Chen', headline: 'Full Stack Developer', image: null },
    { id: '3', name: 'Emma Williams', headline: 'UX Designer at Microsoft', image: null }
  ]

  return (
    <div className="min-h-screen bg-gray-100 py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Sidebar - Profile Card */}
          <div className="lg:col-span-3">
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              {/* Cover */}
              <div className="h-16 bg-gradient-to-r from-blue-600 to-blue-700"></div>
              
              {/* Profile Info */}
              <div className="px-4 pb-4 text-center -mt-8">
                <div className="w-16 h-16 mx-auto rounded-full bg-blue-700 border-4 border-white flex items-center justify-center text-2xl font-bold text-white">
                  {(session.user?.name || session.user?.email || 'U').charAt(0).toUpperCase()}
                </div>
                <h3 className="mt-3 text-base font-bold text-gray-900">
                  {session.user?.name || session.user?.email}
                </h3>
                <p className="text-sm text-gray-600 mt-1">Professional Network Member</p>
                
                <div className="border-t border-gray-200 mt-4 pt-3 space-y-2">
                  <Link href="/profile" className="text-sm text-gray-700 hover:text-blue-600 flex justify-between items-center py-2">
                    <span>Profile viewers</span>
                    <span className="text-blue-600 font-bold">24</span>
                  </Link>
                  <Link href="/network" className="text-sm text-gray-700 hover:text-blue-600 flex justify-between items-center py-2">
                    <span>Connections</span>
                    <span className="text-blue-600 font-bold">347</span>
                  </Link>
                </div>

                <div className="border-t border-gray-200 mt-3 pt-3">
                  <Link href="/premium" className="text-sm text-blue-600 font-semibold hover:underline flex items-center gap-2 justify-center py-2">
                    <PremiumIcon className="h-4 w-4" />
                    Try Premium
                  </Link>
                </div>
              </div>
            </div>

            {/* Saved Items */}
            <div className="mt-4 bg-white rounded-lg border border-gray-200 px-4 py-3">
              <Link href="/jobs/saved" className="text-sm text-gray-700 hover:text-blue-600 font-medium flex items-center gap-3">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                </svg>
                My saved items
              </Link>
            </div>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-6 space-y-4">
            {/* Post Creation Card */}
            <div className="bg-white rounded-lg border border-gray-200 p-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-blue-700 text-white flex items-center justify-center text-lg font-bold">
                  {(session.user?.name || 'U').charAt(0).toUpperCase()}
                </div>
                <Link href="/feed" className="flex-1 px-4 py-2 bg-gray-50 border border-gray-300 rounded-full text-sm text-gray-600 hover:bg-gray-100 transition">
                  Start a post, try writing an article
                </Link>
              </div>
              <div className="flex justify-between mt-3 pt-2 border-t border-gray-200">
                <button className="flex items-center gap-2 text-sm text-gray-600 hover:bg-gray-50 px-3 py-2 rounded font-semibold transition">
                  <svg className="w-5 h-5 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" />
                  </svg>
                  <span>Photo</span>
                </button>
                <button className="flex items-center gap-2 text-sm text-gray-600 hover:bg-gray-50 px-3 py-2 rounded font-semibold transition">
                  <svg className="w-5 h-5 text-orange-600" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm3 2h6v4H7V5zm8 8v2h1v-2h-1zm-2-2H7v4h6v-4zm2 0h1V9h-1v2zm1-4V5h-1v2h1zM5 5v2H4V5h1zm0 4H4v2h1V9zm-1 4h1v2H4v-2z" clipRule="evenodd" />
                  </svg>
                  <span>Event</span>
                </button>
                <button className="flex items-center gap-2 text-sm text-gray-600 hover:bg-gray-50 px-3 py-2 rounded font-semibold transition">
                  <svg className="w-5 h-5 text-red-600" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M12 7a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0V8.414l-4.293 4.293a1 1 0 01-1.414 0L8 10.414l-4.293 4.293a1 1 0 01-1.414-1.414l5-5a1 1 0 011.414 0L11 10.586 14.586 7H12z" clipRule="evenodd" />
                  </svg>
                  <span>Write article</span>
                </button>
              </div>
            </div>

            {/* Feed Posts - Placeholder */}
            <div className="bg-white rounded-lg border border-gray-200 p-6 text-center">
              <p className="text-gray-600">Loading feed...</p>
            </div>
          </div>

          {/* Right Sidebar - Suggested */}
          <div className="lg:col-span-3">,
            {/* Suggested Users */}
            <div className="bg-white rounded-lg border border-gray-200">
              <div className="px-4 py-3 border-b border-gray-200">
                <h3 className="font-bold text-base text-gray-900">People you may know</h3>
              </div>
              <div className="divide-y divide-gray-200">,
                {suggestedConnections.map((connection) => (
                  <div key={connection.id} className="px-4 py-3 hover:bg-gray-50">
                    <div className="flex gap-2">
                      <div className="w-12 h-12 rounded-full bg-gray-300 flex-shrink-0 flex items-center justify-center text-sm font-semibold text-white">,
                        {connection.name.charAt(0)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="text-sm font-semibold text-gray-900 truncate">{connection.name}</h4>
                        <p className="text-xs text-gray-600 line-clamp-2">{connection.headline}</p>
                        <button className="mt-2 px-3 py-1 border border-blue-600 text-blue-600 rounded-full text-xs font-semibold hover:bg-blue-50">
                          Connect
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Learning Recommendations */}
            <div className="bg-white rounded-lg border border-gray-200 px-4 py-3">
              <h3 className="text-sm font-semibold text-gray-900 mb-2">Today's trending courses</h3>'
              <ol className="space-y-2 text-xs">
                <li className="text-gray-700 hover:text-blue-600 cursor-pointer">1. React - The Complete Guide</li>
                <li className="text-gray-700 hover:text-blue-600 cursor-pointer">2. AWS Certified Developer</li>
                <li className="text-gray-700 hover:text-blue-600 cursor-pointer">3. Leadership Principles</li>
              </ol>
              <Link href="/learning" className="inline-block mt-3 text-xs text-blue-600 font-semibold hover:underline">
                Show more
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
