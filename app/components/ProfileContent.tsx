'use client'

import { Session } from 'next-auth'
import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'
import { ProfileImageUpload } from './ProfileImageUpload'

interface ProfileContentProps {
  session: Session
}

export default function ProfileContent({ session }: ProfileContentProps) {
  const [isEditingImage, setIsEditingImage] = useState(false)
  const [userImage, setUserImage] = useState(session.user?.image)

  return (
    <main className="bg-gray-50 min-h-screen">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Profile Header Card */}
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden mb-6">
          <div className="h-32 bg-gradient-to-r from-blue-100 to-blue-50"></div>

          <div className="px-6 pb-6">
            <div className="flex flex-col sm:flex-row gap-4 -mt-16 mb-4">
              {/* Profile Image */}
              <div className="relative">
                <div className="w-32 h-32 rounded-full bg-gradient-to-br from-blue-400 to-blue-700 text-white flex items-center justify-center text-5xl font-bold border-4 border-white flex-shrink-0 overflow-hidden">
                  {userImage ? (
                    <Image
                      src={userImage}
                      alt={session.user?.name || 'User'}
                      width={128}
                      height={128}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span>{(session.user?.name || 'U').charAt(0).toUpperCase()}</span>
                  )}
                </div>
                {isEditingImage && (
                  <div className="absolute inset-0 rounded-full">
                    <ProfileImageUpload
                      currentImage={userImage}
                      onUploadSuccess={(imageUrl: string) => {
                        setUserImage(imageUrl)
                        setIsEditingImage(false)
                      }}
                    />
                  </div>
                )}
                {!isEditingImage && (
                  <button
                    onClick={() => setIsEditingImage(true)}
                    className="absolute bottom-0 right-0 w-10 h-10 bg-blue-700 text-white rounded-full flex items-center justify-center shadow-lg hover:bg-blue-800 transition-colors border-2 border-white"
                    title="Change profile picture"
                  >
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" />
                    </svg>
                  </button>
                )}
              </div>

              <div className="flex-1 pt-4">
                <h1 className="text-3xl font-bold text-gray-900">{session.user?.name || 'User'}</h1>
                <p className="text-gray-600 mt-1">{session.user?.email || 'Email not set'}</p>
                <p className="text-gray-600">Professional Title • Company</p>
                <div className="flex gap-2 mt-4">
                  <Link 
                    href="/profile/edit"
                    className="px-6 py-2 bg-blue-700 text-white font-semibold rounded-full hover:bg-blue-800 transition-colors"
                  >
                    Edit profile
                  </Link>
                  <button className="px-6 py-2 border border-gray-300 text-gray-700 font-semibold rounded-full hover:bg-gray-50 transition-colors">
                    Share profile
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* About */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">About</h2>
              <p className="text-gray-600 leading-relaxed">
                Passionate professional with expertise in product management, strategy, and innovation. Dedicated to building products that make a difference. Always eager to learn and collaborate with talented teams.
              </p>
            </div>

            {/* Experience */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Experience</h2>
              <div className="space-y-6">
                {[
                  { role: 'Senior Product Manager', company: 'TechCorp', period: 'Jan 2023 - Present', desc: 'Leading product strategy and cross-functional teams' }, { role: 'Product Manager', company: 'StartupXYZ', period: 'Jun 2021 - Dec 2022', desc: 'Managed product roadmap and user engagement' }
                ].map((exp, i) => (
                  <div key={i} className="pb-6 border-b border-gray-100 last:border-0 last:pb-0">
                    <h3 className="font-semibold text-gray-900">{exp.role}</h3>
                    <p className="text-gray-700">{exp.company}</p>
                    <p className="text-sm text-gray-600">{exp.period}</p>
                    <p className="text-gray-600 mt-2">{exp.desc}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Education */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Education</h2>
              <div className="space-y-4">
                {[
                  { school: 'University of California', degree: 'Master of Business Administration', year: '2019' }, { school: 'State University', degree: 'Bachelor of Science in Computer Science', year: '2017' }
                ].map((edu, i) => (
                  <div key={i} className="pb-4 border-b border-gray-100 last:border-0 last:pb-0">
                    <h3 className="font-semibold text-gray-900">{edu.school}</h3>
                    <p className="text-gray-700">{edu.degree}</p>
                    <p className="text-sm text-gray-600">{edu.year}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Skills */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Skills</h2>
              <div className="flex flex-wrap gap-2">
                {['Product Management', 'Strategy', 'Leadership', 'Analytics', 'Communication', 'User Research', 'Roadmapping', 'Data Analysis'].map((skill) => (
                  <span key={skill} className="px-3 py-1.5 bg-blue-50 text-blue-700 text-sm font-medium rounded-full">
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Quick Info */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Quick Info</h2>
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">📍</span>
                  <span className="text-gray-700">San Francisco, CA</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-2xl">💼</span>
                  <span className="text-gray-700">Open to opportunities</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-2xl">🔗</span>
                  <span className="text-gray-700">example.com</span>
                </div>
              </div>
            </div>

            {/* Stats */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Stats</h2>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">Connections</span>
                  <span className="font-semibold text-gray-900">523</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">Profile Views</span>
                  <span className="font-semibold text-gray-900">1,234</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">Post Impressions</span>
                  <span className="font-semibold text-gray-900">5,678</span>
                </div>
              </div>
            </div>

            {/* Recent Activity */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Recent Activity</h2>
              <div className="space-y-3 text-sm">
                <p className="text-gray-600">💬 Commented on a post • 2 days ago</p>
                <p className="text-gray-600">❤️ Liked a post • 3 days ago</p>
                <p className="text-gray-600">✍️ Posted something • 1 week ago</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}
