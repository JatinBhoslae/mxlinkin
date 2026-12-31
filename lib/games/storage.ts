const PREFIX = 'mxlinkin-puzzle'

interface DailyState {
  dateKey: string
  completed: boolean
  streak: number
  bestSeconds?: number
}

const todayKey = () => new Date().toISOString().slice(0, 10)

export function getPuzzleState(slug: string): DailyState {
  if (typeof window === 'undefined') {
    return { dateKey: todayKey(), completed: false, streak: 0 }
  }

  const key = `${PREFIX}:${slug}`
  const raw = localStorage.getItem(key)
  const now = todayKey()

  if (!raw) return { dateKey: now, completed: false, streak: 0 }

  try {
    const parsed = JSON.parse(raw) as DailyState
    if (parsed.dateKey === now) return parsed

    return {
      dateKey: now,
      completed: false,
      streak: parsed.completed ? parsed.streak : Math.max(0, parsed.streak - 1),
      bestSeconds: parsed.bestSeconds,
    }
  } catch {
    return { dateKey: now, completed: false, streak: 0 }
  }
}

export function completePuzzle(slug: string, seconds?: number): DailyState {
  const prev = getPuzzleState(slug)
  const next: DailyState = {
    dateKey: todayKey(),
    completed: true,
    streak: prev.completed ? prev.streak : prev.streak + 1,
    bestSeconds:
      typeof seconds === 'number'
        ? typeof prev.bestSeconds === 'number'
          ? Math.min(prev.bestSeconds, seconds)
          : seconds
        : prev.bestSeconds,
  }

  if (typeof window !== 'undefined') {
    localStorage.setItem(`${PREFIX}:${slug}`, JSON.stringify(next))
  }

  return next
}
