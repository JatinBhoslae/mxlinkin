'use client'

import { useMemo, useState, useEffect } from 'react'
import { PuzzleShell } from './PuzzleShell'
import { completePuzzle, getPuzzleState } from '@/lib/games/storage'

const shuffled = () => [...Array(9).keys()].map((i) => i + 1).sort(() => Math.random() - 0.5)

export function ZipGame() {
  const [order, setOrder] = useState<number[]>(() => shuffled())
  const [next, setNext] = useState(1)
  const [state, setState] = useState(() => getPuzzleState('zip'))
  const [seconds, setSeconds] = useState(0)

  useEffect(() => {
    const t = setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => clearInterval(t)
  }, [])

  const completed = next === 10 || state.completed

  const handleTap = (value: number) => {
    if (completed) return
    if (value === next) {
      const after = next + 1
      setNext(after)
      if (after === 10) setState(completePuzzle('zip', seconds))
    }
  }

  const reset = () => {
    setOrder(shuffled())
    setNext(1)
    setSeconds(0)
  }

  return (
    <PuzzleShell
      title="Zip"
      subtitle="Tap the numbers in ascending order."
      completed={completed}
      streak={state.streak}
      timerSeconds={seconds}
      onReset={reset}
    >
      <div className="grid grid-cols-3 gap-3">
        {order.map((n) => (
          <button
            key={n}
            onClick={() => handleTap(n)}
            className={`h-16 rounded-lg border text-lg font-semibold transition ${
              n < next ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-white hover:bg-gray-50 border-gray-200 text-gray-800'
            }`}
          >
            {n}
          </button>
        ))}
      </div>
      <p className="text-sm text-gray-600 mt-4">Next: <span className="font-semibold">{next <= 9 ? next : 'Done'}</span></p>
    </PuzzleShell>
  )
}
