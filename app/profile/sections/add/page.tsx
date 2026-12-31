import Link from 'next/link'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'

const sectionGroups = [
  {
    title: 'Core',
    items: [
      { label: 'About', href: '/profile/edit/about' },
      { label: 'Experience', href: '/profile/edit/experience' },
      { label: 'Education', href: '/profile/edit/education' },
      { label: 'Skills', href: '/profile/edit/skills' },
    ],
  },
  {
    title: 'Recommended',
    items: [
      { label: 'Licenses & Certifications', href: '/profile/certifications' },
      { label: 'Projects', href: '/profile/projects' },
      { label: 'Volunteer Experience', href: '/profile/volunteer' },
      { label: 'Publications', href: '/profile/publications' },
      { label: 'Patents', href: '/profile/patents' },
      { label: 'Honors & Awards', href: '/profile/honors' },
      { label: 'Languages', href: '/profile/languages' },
    ],
  },
  {
    title: 'Layout',
    items: [{ label: 'Reorder Sections', href: '/profile/sections/reorder' }],
  },
]

export default function AddProfileSectionPage() {
  return (
    <div className="min-h-screen bg-[#f3f2ef] flex flex-col">
      <Header />
      <main className="flex-1 w-full py-6 sm:py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-[1128px] mx-auto space-y-5">
          {/* Header Card */}
          <section className="bg-white rounded-xl border border-gray-200 p-6 sm:p-8 text-center shadow-xs">
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">Add Profile Section</h1>
            <p className="text-sm text-gray-600 mt-2 max-w-xl mx-auto leading-relaxed">
              Choose a section to add or update on your profile to showcase your experience, credentials, and achievements.
            </p>
          </section>

          {/* Section Groups */}
          {sectionGroups.map((group) => (
            <section key={group.title} className="bg-white rounded-xl border border-gray-200 p-6 sm:p-7 shadow-xs">
              <h2 className="text-lg font-bold text-gray-900 mb-4">{group.title}</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {group.items.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="group flex items-center justify-between rounded-xl border border-gray-200 px-4 py-3.5 text-sm font-semibold text-gray-800 transition hover:border-[#0a66c2]/50 hover:bg-[#f3f7fd] hover:text-[#0a66c2] shadow-xs"
                  >
                    <span>{item.label}</span>
                    <span className="text-gray-400 group-hover:text-[#0a66c2] transition-colors">→</span>
                  </Link>
                ))}
              </div>
            </section>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  )
}
