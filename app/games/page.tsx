import Link from 'next/link'
import { PUZZLES } from '@/lib/games/catalog'

export default function GamesHubPage() {
  return (
    <section className="rounded-[28px] border border-[#ddd7cb] bg-white p-5 shadow-sm sm:p-6 w-full max-w-5xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Puzzles</h1>
        <p className="text-gray-600 mb-6">Train your brain with daily games.</p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {PUZZLES.map((puzzle) => (
            <Link
              key={puzzle.slug}
              href={`/games/${puzzle.slug}`}
              className="bg-white border border-gray-200 rounded-xl p-4 hover:shadow-sm transition"
            >
              <h2 className="font-semibold text-gray-900">{puzzle.name}</h2>
              <p className="text-sm text-gray-600 mt-1">{puzzle.description}</p>
              <div className="text-sm text-blue-600 mt-3">Play now</div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}
