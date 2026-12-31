import Link from 'next/link'
import { PUZZLES, PuzzleSlug } from '@/lib/games/catalog'
import { ChevronRight, Gamepad2 } from 'lucide-react'

const PUZZLE_ICONS: Record<PuzzleSlug, string> = {
  zip: '⚡',
  mini: '🧩',
  sudoku: '🔢',
  tango: '🎯',
  queens: '👑',
  crossclimb: '🧗',
  pinpoint: '📍',
}

export function PuzzleRailList() {
  return (
    <div className="rounded-xl border border-[#E5E7EB] bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-50 text-[#0A66C2]">
            <Gamepad2 className="h-4 w-4" />
          </div>
          <div>
            <h4 className="text-sm font-semibold text-slate-900 leading-tight">Today&apos;s puzzles</h4>
            <p className="text-[11px] text-slate-500">Quick daily mental workout</p>
          </div>
        </div>
      </div>

      <div className="space-y-1">
        {PUZZLES.slice(0, 4).map((p) => {
          const icon = PUZZLE_ICONS[p.slug] || '🧩'
          return (
            <Link
              key={p.slug}
              href={`/games/${p.slug}`}
              className="group flex items-center justify-between rounded-lg p-2 transition hover:bg-[#F3F6F8]"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-sm group-hover:scale-105 transition-transform">
                  {icon}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-slate-800 group-hover:text-[#0A66C2] transition-colors">
                    {p.name}
                  </p>
                  <p className="text-[11px] text-slate-500 truncate">{p.description}</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0 pl-2">
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                  {p.eta}
                </span>
                <ChevronRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-[#0A66C2] transition-colors" />
              </div>
            </Link>
          )
        })}
      </div>

      <div className="mt-3 border-t border-[#E5E7EB] pt-2.5 text-center">
        <Link
          href="/games"
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#0A66C2] hover:underline"
        >
          <span>Show all puzzles</span>
          <ChevronRight className="h-3 w-3" />
        </Link>
      </div>
    </div>
  )
}
