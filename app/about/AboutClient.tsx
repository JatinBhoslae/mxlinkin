'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { type FormEvent, useState } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Briefcase,
  Building2,
  CheckCircle2,
  Globe2,
  Handshake,
  Layers,
  Link2,
  Mail,
  MapPin,
  MessageSquare,
  Newspaper,
  Phone,
  Rocket,
  Send,
  Shield,
  Sparkles,
  Target,
  Users,
  Video,
} from 'lucide-react'

/* ------------------------------------------------------------------ */
/*  Data                                                               */
/* ------------------------------------------------------------------ */

const navLinks = [
  { label: 'About', href: '#about' },
  { label: 'Mission & Vision', href: '#mission' },
  { label: 'Features', href: '#features' },
  { label: 'Services', href: '#services' },
  { label: 'Contact', href: '#contact' },
]

const stats = [
  { value: '1B+', label: 'Professional community', icon: Users },
  { value: '240+', label: 'Countries & regions', icon: Globe2 },
  { value: '68M', label: 'Companies represented', icon: Building2 },
  { value: '99.9%', label: 'Platform uptime', icon: Shield },
]

const missionPoints = [
  'Connect every professional to real economic opportunity.',
  'Make skill-building accessible, practical, and continuous.',
  'Help organizations hire and grow with better signal.',
  'Keep trust, privacy, and member control at the center.',
]

const features = [
  {
    icon: Rocket,
    title: 'Professional Feed',
    description:
      'A focused feed of ideas, insights, and opportunities from the people and companies shaping your industry.',
    href: '/feed',
    cta: 'Open feed',
  },
  {
    icon: Users,
    title: 'Smart Network',
    description:
      'Discover relevant people, follow topics you care about, and turn weak ties into lasting relationships.',
    href: '/network',
    cta: 'Grow network',
  },
  {
    icon: Briefcase,
    title: 'Jobs & Talent',
    description:
      'Find roles that match your skills or publish openings and connect with quality candidates faster.',
    href: '/jobs',
    cta: 'Browse jobs',
  },
  {
    icon: BookOpen,
    title: 'Learning Hub',
    description:
      'Short courses, guided paths, and live workshops that turn curiosity into measurable expertise.',
    href: '/learning',
    cta: 'Start learning',
  },
  {
    icon: MessageSquare,
    title: 'Messaging & Calls',
    description:
      'Real-time messaging, group conversations, and call rooms built for productive professional dialogue.',
    href: '/messaging',
    cta: 'Open inbox',
  },
  {
    icon: Newspaper,
    title: 'Newsletters & Articles',
    description:
      'Publish long-form thinking, build subscribers, and grow an audience that values your expertise.',
    href: '/newsletters',
    cta: 'Explore publications',
  },
]

const services = [
  {
    icon: Building2,
    kicker: 'For organizations',
    title: 'Talent Solutions',
    description:
      'Post roles, run recruiter search, and manage applicants with structured pipelines and shared hiring feedback.',
    href: '/recruiter',
    cta: 'Hire with MXLinkin',
  },
  {
    icon: Sparkles,
    kicker: 'For growth teams',
    title: 'Marketing Solutions',
    description:
      'Reach decision makers with sponsored content, company pages, and campaign reporting you can act on.',
    href: '/marketing',
    cta: 'Advertise with us',
  },
  {
    icon: Target,
    kicker: 'For sellers',
    title: 'Sales Navigator',
    description:
      'Turn the professional graph into pipeline with lead lists, buying-intent alerting, and CRM sync.',
    href: '/sales',
    cta: 'Explore sales tools',
  },
  {
    icon: Handshake,
    kicker: 'For learners',
    title: 'Learning Solutions',
    description:
      'Give teams curated skill paths, certifications, and live coaching that keep pace with business needs.',
    href: '/learning',
    cta: 'See learning paths',
  },
  {
    icon: Layers,
    kicker: 'For builders',
    title: 'Integrations & APIs',
    description:
      'Connect ATS, CRM, and analytics platforms with secure integrations and developer-friendly endpoints.',
    href: '/integrations',
    cta: 'View integrations',
  },
  {
    icon: Globe2,
    kicker: 'For communities',
    title: 'Company & Group Pages',
    description:
      'Host communities, share updates, and build an employer brand that candidates and customers trust.',
    href: '/companies',
    cta: 'Build your page',
  },
]

const values = [
  {
    icon: Shield,
    title: 'Members first',
    description: 'Your data, your control. We design for clarity, safety, and informed choices.',
  },
  {
    icon: Globe2,
    title: 'Opportunity for all',
    description: 'Access to work, learning, and networks should not depend on where you were born.',
  },
  {
    icon: Sparkles,
    title: 'Craft over noise',
    description: 'We ship thoughtful product, not attention traps. Utility always beats gimmicks.',
  },
]

const contactChannels = [
  {
    icon: Mail,
    title: 'General inquiries',
    value: 'hello@mxlinkin.com',
    href: 'mailto:hello@mxlinkin.com',
    action: 'Email us',
  },
  {
    icon: Briefcase,
    title: 'Sales & partnerships',
    value: 'sales@mxlinkin.com',
    href: 'mailto:sales@mxlinkin.com',
    action: 'Talk to sales',
  },
  {
    icon: Shield,
    title: 'Trust & safety',
    value: 'trust@mxlinkin.com',
    href: 'mailto:trust@mxlinkin.com',
    action: 'Report an issue',
  },
  {
    icon: Phone,
    title: 'Support line',
    value: '+1 (415) 555-0142',
    href: 'tel:+14155550142',
    action: 'Call support',
  },
]

const socials = [
  { label: 'LinkedIn', href: 'https://www.linkedin.com', icon: Link2 },
  { label: 'X', href: 'https://x.com', icon: Link2 },
  { label: 'Instagram', href: 'https://www.instagram.com', icon: Link2 },
  { label: 'YouTube', href: 'https://www.youtube.com', icon: Video },
]

const offices = [
  { city: 'Global HQ', place: 'Sunnyvale, California', note: 'Product, engineering & leadership' },
  { city: 'Europe', place: 'Dublin, Ireland', note: 'Trust, safety & international growth' },
  { city: 'Asia Pacific', place: 'Singapore', note: 'Sales & market expansion' },
]

/* ------------------------------------------------------------------ */
/*  Page                                                               */
/* ------------------------------------------------------------------ */

export default function AboutClient() {
  const router = useRouter()
  const { data: session, status } = useSession()
  const isSignedIn = status === 'authenticated' && Boolean(session?.user)

  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitted, setSubmitted] = useState(false)

  function handleChange(field: keyof typeof form, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }))
    setErrors((prev) => {
      if (!prev[field]) return prev
      const next = { ...prev }
      delete next[field]
      return next
    })
    if (submitted) setSubmitted(false)
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const nextErrors: Record<string, string> = {}
    if (!form.name.trim()) nextErrors.name = 'Please enter your name.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      nextErrors.email = 'Please enter a valid email address.'
    }
    if (form.message.trim().length < 10) {
      nextErrors.message = 'Please add a few more details (10+ characters).'
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      setSubmitted(false)
      return
    }

    setErrors({})
    setSubmitted(true)
  }

  return (
    <div className="bg-[#f4f2ee] text-slate-800">
      {/* ----------------------------- Hero ----------------------------- */}
      <section className="relative overflow-hidden bg-[#0a66c2] text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-40 [background:radial-gradient(circle_at_15%_20%,rgba(255,255,255,0.35),transparent_45%),radial-gradient(circle_at_85%_10%,rgba(255,255,255,0.22),transparent_40%)]"
        />
        <div className="relative mx-auto max-w-[1128px] px-4 pb-14 pt-12 sm:px-6 sm:pb-20 sm:pt-16 lg:px-8">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-white/90">
            <Sparkles className="h-3.5 w-3.5" />
            About MXLinkin
          </span>

          <h1 className="mt-5 max-w-3xl text-3xl font-bold leading-tight tracking-tight sm:text-4xl lg:text-5xl">
            The professional network built for real economic opportunity.
          </h1>

          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-white/85 sm:text-base">
            MXLinkin brings the essentials of a professional life into one workspace — a trusted
            network, a hiring marketplace, continuous learning, and the tools companies need to grow
            the people who power them.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            {!isSignedIn && (
              <Link
                href="/auth/signup"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-[#0a66c2] shadow-sm transition hover:bg-blue-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0a66c2]"
              >
                Join MXLinkin
                <ArrowRight className="h-4 w-4" />
              </Link>
            )}
            <Link
              href="#services"
              className="inline-flex items-center justify-center gap-2 rounded-full border border-white/40 bg-white/5 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0a66c2]"
            >
              Explore solutions
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>

          {/* Sticky-style section nav */}
          <nav aria-label="Page sections" className="mt-10 flex flex-wrap gap-2">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="rounded-full border border-white/25 px-3.5 py-1.5 text-xs font-medium text-white/85 transition hover:border-white/60 hover:bg-white/10 hover:text-white"
              >
                {link.label}
              </a>
            ))}
          </nav>
        </div>
      </section>

      {/* ----------------------------- Stats ---------------------------- */}
      <section aria-label="MXLinkin at a glance" className="relative z-10 mx-auto -mt-8 max-w-[1128px] px-4 sm:px-6 lg:px-8">
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-[#e4dfd5] bg-[#e4dfd5] shadow-sm lg:grid-cols-4">
          {stats.map((stat) => {
            const Icon = stat.icon
            return (
              <div key={stat.label} className="bg-white px-5 py-6 text-center sm:px-6">
                <Icon className="mx-auto h-5 w-5 text-[#0a66c2]" aria-hidden="true" />
                <dd className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  {stat.value}
                </dd>
                <dt className="mt-1 text-[11px] font-medium uppercase tracking-wider text-slate-500 sm:text-xs">
                  {stat.label}
                </dt>
              </div>
            )
          })}
        </dl>
      </section>

      {/* --------------------------- About us --------------------------- */}
      <section id="about" className="scroll-mt-24">
        <div className="mx-auto max-w-[1128px] px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:gap-14">
            <div>
              <SectionHeading
                eyebrow="Our story"
                title="A professional network, reworked for how work actually happens"
              />
              <div className="mt-5 space-y-4 text-sm leading-relaxed text-slate-600 sm:text-[15px]">
                <p>
                  MXLinkin was founded on a simple belief: careers are built through trusted
                  relationships. For too long, professional tools have been split across a job board, a
                  chat app, three spreadsheets, and a learning portal. We replaced that fragmentation
                  with a single, coherent workspace.
                </p>
                <p>
                  Members use MXLinkin to stay visible to the right people, learn the skills their next
                  role demands, and find work that matches their ambitions. Organizations use the same
                  graph to hire with more signal, market with more relevance, and develop the talent
                  they already have.
                </p>
                <p>
                  Every surface of the product — feed, network, messages, jobs, learning, company pages
                  — shares one identity, one notification model, and one set of privacy controls. That
                  consistency is deliberate: it is what makes a professional network feel like
                  infrastructure rather than a feed you have to manage.
                </p>
              </div>

              <div className="mt-8 grid gap-4 sm:grid-cols-3">
                {values.map((value) => {
                  const Icon = value.icon
                  return (
                    <div
                      key={value.title}
                      className="rounded-xl border border-[#e6e1d8] bg-white p-4 transition hover:border-[#0a66c2]/40 hover:shadow-sm"
                    >
                      <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#0a66c2]/10 text-[#0a66c2]">
                        <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                      </span>
                      <h3 className="mt-3 text-sm font-semibold text-slate-900">{value.title}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-500">{value.description}</p>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Brand panel */}
            <aside className="lg:pl-2">
              <div className="overflow-hidden rounded-2xl border border-[#e6e1d8] bg-white shadow-sm">
                <div className="bg-[linear-gradient(135deg,#0a66c2_0%,#004182_100%)] p-6 text-white">
                  <div className="flex items-center gap-3">
                    <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-white text-lg font-black tracking-tight text-[#0a66c2] shadow-sm">
                      MX
                    </span>
                    <div>
                      <p className="text-lg font-bold tracking-tight">MXLinkin</p>
                      <p className="text-xs text-white/75">Professional network &amp; talent platform</p>
                    </div>
                  </div>
                  <p className="mt-5 text-xs leading-relaxed text-white/85">
                    One account for your network, your next role, your learning, and the people you
                    work with. Built mobile-first, accessible by default.
                  </p>
                </div>

                <dl className="divide-y divide-[#efebe3] text-sm">
                  {[
                    ['Founded', '2024'],
                    ['Platform', 'Web, iOS & Android'],
                    ['Coverage', '240+ countries & regions'],
                    ['Members speak', '26 languages'],
                  ].map(([label, value]) => (
                    <div key={label} className="flex items-center justify-between px-6 py-3">
                      <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">
                        {label}
                      </dt>
                      <dd className="text-sm font-semibold text-slate-800">{value}</dd>
                    </div>
                  ))}
                </dl>

                <div className="border-t border-[#efebe3] bg-[#faf9f6] px-6 py-4">
                  <Link
                    href="/careers"
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0a66c2] hover:underline"
                  >
                    We&apos;re hiring — see open roles
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>

      {/* ------------------------- Mission & Vision --------------------- */}
      <section id="mission" className="scroll-mt-24 border-y border-[#e6e1d8] bg-white">
        <div className="mx-auto max-w-[1128px] px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
          <SectionHeading
            eyebrow="Why we exist"
            title="Mission, vision, and the principles behind the product"
            align="center"
          />

          <div className="mt-10 grid gap-6 lg:grid-cols-2">
            <article className="relative overflow-hidden rounded-2xl border border-[#e6e1d8] bg-[#f4f2ee] p-6 sm:p-8">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#0a66c2] text-white shadow-sm">
                <Target className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="mt-4 text-xl font-bold tracking-tight text-slate-900">Our mission</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                To connect every professional to economic opportunity — and give them the skills,
                relationships, and visibility to act on it.
              </p>
              <ul className="mt-5 space-y-2.5">
                {missionPoints.map((point) => (
                  <li key={point} className="flex gap-2.5 text-sm text-slate-700">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0a66c2]" aria-hidden="true" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </article>

            <article className="relative overflow-hidden rounded-2xl border border-[#e6e1d8] bg-[#f4f2ee] p-6 sm:p-8">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-slate-900 text-white shadow-sm">
                <Globe2 className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="mt-4 text-xl font-bold tracking-tight text-slate-900">Our vision</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                A world where professional progress is determined by skill and effort — and where
                anyone, anywhere can build a career with confidence.
              </p>
              <div className="mt-6 space-y-4">
                {[
                  {
                    year: '2026',
                    text: 'Unified professional workspace: network, hiring, and learning in one product.',
                  },
                  {
                    year: '2027',
                    text: 'Skills-first matching that recommends opportunity by capability, not pedigree.',
                  },
                  {
                    year: '2028',
                    text: 'Open integrations so every organization can build on the professional graph.',
                  },
                ].map((item) => (
                  <div key={item.year} className="flex gap-4">
                    <span className="w-12 shrink-0 pt-0.5 text-xs font-bold tracking-wider text-[#0a66c2]">
                      {item.year}
                    </span>
                    <div className="flex-1 border-l-2 border-[#0a66c2]/20 pl-4 pb-1">
                      <p className="text-sm leading-relaxed text-slate-700">{item.text}</p>
                    </div>
                  </div>
                ))}
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* ----------------------------- Features ------------------------- */}
      <section id="features" className="scroll-mt-24">
        <div className="mx-auto max-w-[1128px] px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <SectionHeading
              eyebrow="What you get"
              title="Everything a professional career needs, in one place"
            />
            <Link
              href="/feed"
              className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-[#0a66c2] hover:underline"
            >
              See it in action
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => {
              const Icon = feature.icon
              return (
                <article
                  key={feature.title}
                  className="group flex flex-col rounded-2xl border border-[#e6e1d8] bg-white p-6 transition hover:-translate-y-0.5 hover:border-[#0a66c2]/45 hover:shadow-md"
                >
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#0a66c2]/10 text-[#0a66c2] transition group-hover:bg-[#0a66c2] group-hover:text-white">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 text-base font-semibold text-slate-900">{feature.title}</h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600">
                    {feature.description}
                  </p>
                  <Link
                    href={feature.href}
                    className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#0a66c2] transition group-hover:gap-2.5"
                  >
                    {feature.cta}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </article>
              )
            })}
          </div>
        </div>
      </section>

      {/* ----------------------------- Services ------------------------- */}
      <section id="services" className="scroll-mt-24 border-y border-[#e6e1d8] bg-white">
        <div className="mx-auto max-w-[1128px] px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-[0.85fr_1.15fr] lg:gap-12">
            <div>
              <SectionHeading eyebrow="Services" title="Solutions for members, teams, and organizations" />
              <p className="mt-4 text-sm leading-relaxed text-slate-600">
                MXLinkin is more than a network. Each product line is designed to solve a specific
                business problem — and they all run on the same professional graph, so nothing you
                build is siloed.
              </p>
              <a
                href="#contact"
                className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#0a66c2] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#004182] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0a66c2] focus-visible:ring-offset-2"
              >
                Talk to our team
                <ArrowRight className="h-4 w-4" />
              </a>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {services.map((service) => {
                const Icon = service.icon
                return (
                  <article
                    key={service.title}
                    className="rounded-2xl border border-[#e6e1d8] bg-[#faf9f6] p-5 transition hover:border-[#0a66c2]/40 hover:bg-white hover:shadow-sm"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-white text-[#0a66c2] ring-1 ring-[#e6e1d8]">
                        <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                      </span>
                      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                        {service.kicker}
                      </p>
                    </div>
                    <h3 className="mt-3 text-sm font-semibold text-slate-900">{service.title}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{service.description}</p>
                    <Link
                      href={service.href}
                      className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#0a66c2] hover:underline"
                    >
                      {service.cta}
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  </article>
                )
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ----------------------------- Contact -------------------------- */}
      <section id="contact" className="scroll-mt-24">
        <div className="mx-auto max-w-[1128px] px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
          <SectionHeading
            eyebrow="Contact"
            title="Talk to the MXLinkin team"
            align="center"
            description="Questions about the product, partnerships, or press? We usually respond within one business day."
          />

          <div className="mt-10 grid gap-6 lg:grid-cols-[1fr_1.1fr]">
            {/* Channels */}
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                {contactChannels.map((channel) => {
                  const Icon = channel.icon
                  return (
                    <a
                      key={channel.title}
                      href={channel.href}
                      className="group rounded-2xl border border-[#e6e1d8] bg-white p-5 transition hover:border-[#0a66c2]/45 hover:shadow-sm"
                    >
                      <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#0a66c2]/10 text-[#0a66c2]">
                        <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                      </span>
                      <h3 className="mt-3 text-sm font-semibold text-slate-900">{channel.title}</h3>
                      <p className="mt-1 break-words text-xs text-slate-600">{channel.value}</p>
                      <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#0a66c2] group-hover:underline">
                        {channel.action}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </a>
                  )
                })}
              </div>

              <div className="rounded-2xl border border-[#e6e1d8] bg-white p-5">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <MapPin className="h-4 w-4 text-[#0a66c2]" aria-hidden="true" />
                  Offices
                </h3>
                <ul className="mt-3 space-y-3">
                  {offices.map((office) => (
                    <li key={office.city} className="flex items-start justify-between gap-3 border-b border-[#f0ede6] pb-3 last:border-0 last:pb-0">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                          {office.city}
                        </p>
                        <p className="text-sm font-medium text-slate-800">{office.place}</p>
                      </div>
                      <p className="max-w-40 text-right text-[11px] leading-relaxed text-slate-500">
                        {office.note}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-[#e6e1d8] bg-[#f4f2ee] p-5">
                <h3 className="text-sm font-semibold text-slate-900">Follow MXLinkin</h3>
                <div className="mt-3 flex flex-wrap gap-2">
                  {socials.map((social) => {
                    const Icon = social.icon
                    return (
                      <a
                        key={social.label}
                        href={social.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={social.label}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#e0dbd2] bg-white text-slate-600 transition hover:border-[#0a66c2] hover:text-[#0a66c2]"
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </a>
                    )
                  })}
                </div>
              </div>
            </div>

            {/* Form */}
            <div className="rounded-2xl border border-[#e6e1d8] bg-white p-6 shadow-sm sm:p-8">
              <h3 className="text-lg font-bold tracking-tight text-slate-900">Send us a message</h3>
              <p className="mt-1 text-xs text-slate-500">
                Fields marked with <span className="text-[#b24020]">*</span> are required.
              </p>

              <form className="mt-6 space-y-4" onSubmit={handleSubmit} noValidate>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field
                    id="about-name"
                    label="Full name"
                    required
                    error={errors.name}
                    value={form.name}
                    onChange={(value) => handleChange('name', value)}
                    placeholder="Jordan Ahmed"
                    autoComplete="name"
                  />
                  <Field
                    id="about-email"
                    label="Work email"
                    type="email"
                    required
                    error={errors.email}
                    value={form.email}
                    onChange={(value) => handleChange('email', value)}
                    placeholder="you@company.com"
                    autoComplete="email"
                  />
                </div>

                <div>
                  <label htmlFor="about-subject" className="block text-xs font-semibold text-slate-700">
                    Subject
                  </label>
                  <select
                    id="about-subject"
                    value={form.subject}
                    onChange={(event) => handleChange('subject', event.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-[#d9d3c8] bg-white px-3 py-2.5 text-sm text-slate-800 transition focus:border-[#0a66c2] focus:outline-none focus:ring-2 focus:ring-[#0a66c2]/20"
                  >
                    <option value="">Select a topic</option>
                    <option value="product">Product question</option>
                    <option value="sales">Sales &amp; pricing</option>
                    <option value="partnership">Partnership</option>
                    <option value="press">Press &amp; media</option>
                    <option value="support">Account support</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="about-message" className="block text-xs font-semibold text-slate-700">
                    Message <span className="text-[#b24020]">*</span>
                  </label>
                  <textarea
                    id="about-message"
                    rows={5}
                    value={form.message}
                    onChange={(event) => handleChange('message', event.target.value)}
                    placeholder="Tell us a little about what you need…"
                    aria-invalid={Boolean(errors.message)}
                    aria-describedby={errors.message ? 'about-message-error' : undefined}
                    className={`mt-1.5 w-full resize-y rounded-lg border bg-white px-3 py-2.5 text-sm text-slate-800 transition focus:outline-none focus:ring-2 ${errors.message
                        ? 'border-[#b24020] focus:border-[#b24020] focus:ring-[#b24020]/20'
                        : 'border-[#d9d3c8] focus:border-[#0a66c2] focus:ring-[#0a66c2]/20'
                      }`}
                  />
                  {errors.message && (
                    <p id="about-message-error" className="mt-1.5 text-xs font-medium text-[#b24020]">
                      {errors.message}
                    </p>
                  )}
                </div>

                <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-2 rounded-full bg-[#0a66c2] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#004182] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0a66c2] focus-visible:ring-offset-2"
                  >
                    <Send className="h-4 w-4" />
                    Send message
                  </button>
                  <button
                    type="button"
                    onClick={() => router.push('/help')}
                    className="inline-flex items-center justify-center gap-1.5 text-sm font-semibold text-slate-600 transition hover:text-[#0a66c2] hover:underline"
                  >
                    Browse Help Center
                    <ArrowUpRight className="h-4 w-4" />
                  </button>
                </div>

                <div aria-live="polite">
                  {submitted && (
                    <p
                      role="status"
                      className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-xs font-medium text-emerald-800"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      Thanks, {form.name.trim().split(' ')[0] || 'there'}! Your message is ready to
                      send. Our team replies within one business day — for urgent account issues, use
                      the Help Center.
                    </p>
                  )}
                </div>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------ CTA ----------------------------- */}
      <section className="border-t border-[#e6e1d8] bg-[#0a66c2] text-white">
        <div className="mx-auto flex max-w-[1128px] flex-col items-start justify-between gap-6 px-4 py-12 sm:px-6 sm:py-14 lg:flex-row lg:items-center lg:px-8">
          <div>
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Ready to grow your career on MXLinkin?
            </h2>
            <p className="mt-2 max-w-xl text-sm text-white/85">
              Create a profile in minutes, connect with your industry, and get matched with
              opportunities that fit your skills.
            </p>
          </div>
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            {isSignedIn ? (
              <Link
                href="/feed"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-[#0a66c2] transition hover:bg-blue-50"
              >
                Go to your feed
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  href="/auth/signup"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-[#0a66c2] transition hover:bg-blue-50"
                >
                  Get started free
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/auth/signin"
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-white/40 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/15"
                >
                  Sign in
                </Link>
              </>
            )}
          </div>
        </div>
      </section>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Small presentational helpers (page-local only)                     */
/* ------------------------------------------------------------------ */

function SectionHeading({
  eyebrow,
  title,
  description,
  align = 'left',
}: {
  eyebrow: string
  title: string
  description?: string
  align?: 'left' | 'center'
}) {
  return (
    <div className={align === 'center' ? 'mx-auto max-w-2xl text-center' : 'max-w-2xl'}>
      <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#0a66c2]">{eyebrow}</p>
      <h2 className="mt-2 text-2xl font-bold leading-tight tracking-tight text-slate-900 sm:text-3xl">
        {title}
      </h2>
      {description && <p className="mt-3 text-sm leading-relaxed text-slate-600">{description}</p>}
    </div>
  )
}

function Field({
  id,
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
  required = false,
  error,
  autoComplete,
}: {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
  type?: string
  required?: boolean
  error?: string
  autoComplete?: string
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-xs font-semibold text-slate-700">
        {label} {required && <span className="text-[#b24020]">*</span>}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`mt-1.5 w-full rounded-lg border bg-white px-3 py-2.5 text-sm text-slate-800 transition focus:outline-none focus:ring-2 ${error
            ? 'border-[#b24020] focus:border-[#b24020] focus:ring-[#b24020]/20'
            : 'border-[#d9d3c8] focus:border-[#0a66c2] focus:ring-[#0a66c2]/20'
          }`}
      />
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-xs font-medium text-[#b24020]">
          {error}
        </p>
      )}
    </div>
  )
}
