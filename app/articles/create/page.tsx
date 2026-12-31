import { Suspense } from 'react'
import ArticleCreateClient from './ArticleCreateClient'

export const dynamic = 'force-dynamic'

export default function CreateArticlePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f3f2ef] py-6">
          <div className="max-w-[900px] mx-auto px-6">
            <div className="text-center py-12">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-gray-300 border-t-blue-600"></div>
              <p className="mt-4 text-gray-600">Loading editor...</p>
            </div>
          </div>
        </div>
      }
    >
      <ArticleCreateClient />
    </Suspense>
  )
}
