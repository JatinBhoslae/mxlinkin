type PuzzleShellProps = {
  title: string
  subtitle: string
  completed: boolean
  streak: number
  timerSeconds: number
  onReset: () => void
  children: React.ReactNode
}

const fmt = (seconds: number) => {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

export function PuzzleShell({
  title,
  subtitle,
  completed,
  streak,
  timerSeconds,
  onReset,
  children,
}: PuzzleShellProps) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-4 sm:p-6">
      <div className="flex items-start justify-between gap-3 mb-4">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">{title}</h1>
          <p className="text-sm text-gray-600 mt-1">{subtitle}</p>
        </div>
        <button
          onClick={onReset}
          className="text-xs font-semibold border border-gray-300 rounded-full px-3 py-1 hover:bg-gray-50"
        >
          Reset
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2 mb-4">
        <span className="text-xs px-2 py-1 rounded-full bg-gray-100 text-gray-700">Timer: {fmt(timerSeconds)}</span>
        <span className="text-xs px-2 py-1 rounded-full bg-gray-100 text-gray-700">Streak: {streak}</span>
        {completed && <span className="text-xs px-2 py-1 rounded-full bg-emerald-100 text-emerald-700 font-semibold">Completed today</span>}
      </div>

      {children}
    </div>
  )
}
