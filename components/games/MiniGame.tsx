'use client'

import { useEffect, useState } from 'react'
import { PuzzleShell } from './PuzzleShell'
import { completePuzzle, getPuzzleState } from '@/lib/games/storage'

const clues = [
  { clue: 'A networking profile summary', answer: 'HEADLINE' },
  { clue: 'A role opening', answer: 'JOB' },
  { clue: 'A short professional update', answer: 'POST' },
]

export function MiniGame() {
  const [values, setValues] = useState<string[]>(() => clues.map(() => ''))
  const [seconds, setSeconds] = useState(0)
  const [state, setState] = useState(() => getPuzzleState('mini'))

  useEffect(() => {
    const t = setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => clearInterval(t)
  }, [])

  const solved = clues.every((c, i) => values[i].trim().toUpperCase() === c.answer) || state.completed

  useEffect(() => {
    if (solved && !state.completed) setState(completePuzzle('mini', seconds))
  }, [solved, seconds, state.completed])

  const reset = () => {
    setValues(clues.map(() => ''))
    setSeconds(0)
  }

  return (
    <PuzzleShell
      title="Mini"
      subtitle="Solve all short clues."
      completed={solved}
      streak={state.streak}
      timerSeconds={seconds}
      onReset={reset}
    >
      <div className="space-y-3">
        {clues.map((c, idx) => (
          <div key={c.clue} className="p-3 border border-gray-200 rounded-lg">
            <p className="text-sm text-gray-700 mb-2"><span className="font-semibold">{idx + 1}.</span> {c.clue}</p>
            <input
              value={values[idx]}
              onChange={(e) =>
                setValues((prev) => {
                  const next = [...prev]
                  next[idx] = e.target.value
                  return next
                })
              }
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
              placeholder="Type answer"
            />
          </div>
        ))}
      </div>
    </PuzzleShell>
  )
}
