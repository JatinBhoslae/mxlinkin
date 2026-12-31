'use client'

import { useEffect, useMemo, useState } from 'react'
import { PuzzleShell } from './PuzzleShell'
import { completePuzzle, getPuzzleState } from '@/lib/games/storage'

const targets = ['COLD', 'CORD', 'CARD', 'WARD', 'WARM']

export function CrossclimbGame() {
  const [rows, setRows] = useState<string[]>(() => targets.map((t, i) => (i === 0 || i === targets.length - 1 ? t : '')))
  const [seconds, setSeconds] = useState(0)
  const [state, setState] = useState(() => getPuzzleState('crossclimb'))

  useEffect(() => {
    const t = setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => clearInterval(t)
  }, [])

  const solved = useMemo(
    () => rows.every((r, i) => r.trim().toUpperCase() === targets[i]) || state.completed,
    [rows, state.completed]
  )

  useEffect(() => {
    if (solved && !state.completed) setState(completePuzzle('crossclimb', seconds))
  }, [solved, seconds, state.completed])

  const reset = () => {
    setRows(targets.map((t, i) => (i === 0 || i === targets.length - 1 ? t : '')))
    setSeconds(0)
  }

  return (
    <PuzzleShell
      title="Crossclimb"
      subtitle="Fill the ladder by changing one letter each step."
      completed={solved}
      streak={state.streak}
      timerSeconds={seconds}
      onReset={reset}
    >
      <div className="space-y-2 max-w-xs">
        {rows.map((row, i) => {
          const locked = i === 0 || i === rows.length - 1
          return (
            <input
              key={i}
              value={row}
              maxLength={4}
              disabled={locked}
              onChange={(e) =>
                setRows((prev) => {
                  const next = [...prev]
                  next[i] = e.target.value.toUpperCase()
                  return next
                })
              }
              className={`w-full px-3 py-2 rounded border font-mono tracking-widest ${
                locked ? 'bg-gray-100 border-gray-300' : 'bg-white border-gray-300'
              }`}
            />
          )
        })}
      </div>
    </PuzzleShell>
  )
}
