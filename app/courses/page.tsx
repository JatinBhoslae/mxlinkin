'use client'

import { CourseCatalog } from '@/components/course-catalog'
import { Header } from '@/components/Header'
import { Sidebar } from '@/components/Sidebar'
import { BookOpen } from 'lucide-react'

export default function CoursesPage() {
  return (
    <div className="min-h-screen bg-[#f3f2ef]">
      <Header />

      <div className="max-w-[1128px] mx-auto px-6 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">,
          {/* Sidebar */}
          <div className="lg:col-span-3 hidden lg:block">
            <Sidebar />
          </div>

          {/* Main Content */}
          <div className="lg:col-span-9">
            <div className="bg-white rounded border border-gray-200 p-6 mb-6">
              <div className="flex items-center gap-3 mb-2">
                <BookOpen className="h-8 w-8 text-blue-600" />
                <h1 className="text-2xl font-semibold text-gray-900">MXLinkin Learning</h1>
              </div>
              <p className="text-sm text-gray-600">
                Unlock your potential with expert-led courses in business, technology, and creative skills
              </p>
            </div>

            <CourseCatalog />
          </div>
        </div>
      </div>
    </div>
  )
}
