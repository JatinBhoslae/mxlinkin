import type { Metadata } from 'next'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import AboutClient from './AboutClient'

export const metadata: Metadata = {
  title: 'About | MXLinkin',
  description:
    'Learn about MXLinkin — the professional network built for real economic opportunity. Our mission, vision, features, services, and how to reach us.',
  openGraph: {
    title: 'About MXLinkin',
    description:
      'The professional network built for real economic opportunity — a trusted network, hiring marketplace, continuous learning, and business solutions in one workspace.',
    type: 'website',
    url: '/about',
    siteName: 'MXLinkin',
  },
  alternates: { canonical: '/about' },
}

export default function AboutPage() {
  return (
    <div className="relative flex min-h-screen flex-col bg-[#f4f2ee]">
      <Header />
      <main className="flex-1">
        <AboutClient />
      </main>
      <Footer variant="compact" className="border-t border-[#ece7dd] bg-[#f4f2ee] py-4" />
    </div>
  )
}
