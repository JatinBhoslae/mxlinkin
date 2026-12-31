'use client'

import { useEffect, useState } from 'react'
import { PuzzleShell } from './PuzzleShell'
import { completePuzzle, getPuzzleState } from '@/lib/games/storage'

const initial = [
  [0, null, null, 1],
  [null, 1, null, null],
  [null, null, 1, null],
  [1, null, null, 0],
] as (number | null)[][]

const solution = [
  [0, 0, 1, 1],
  [1, 1, 0, 0],
  [0, 1, 1, 0],
  [1, 0, 0, 1],
]

export function TangoGame() {
  const [grid, setGrid] = useState<(number | null)[][]>(() => initial.map((r) => [...r]))
  const [seconds, setSeconds] = useState(0)
  const [state, setState] = useState(() => getPuzzleState('tango'))

  useEffect(() => {
    const t = setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => clearInterval(t)
  }, [])

  const solved = grid.every((row, r) => row.every((v, c) => v === solution[r][c])) || state.completed
  useEffect(() => {
    if (solved && !state.completed) setState(completePuzzle('tango', seconds))
  }, [solved, seconds, state.completed])

  const reset = () => {
    setGrid(initial.map((r) => [...r]))
    setSeconds(0)
  }

  return (
    <PuzzleShell
      title="Tango"
      subtitle="Tap cells to toggle 0/1. Keep each row and column balanced."
      completed={solved}
      streak={state.streak}
      timerSeconds={seconds}
      onReset={reset}
    >
      <div className="grid grid-cols-4 gap-2 max-w-xs">
        {grid.map((row, r) =>
          row.map((v, c) => {
            const locked = initial[r][c] !== null
            return (
              <button
                key={`${r}-${c}`}
                disabled={locked}
                onClick={() => {
                  setGrid((prev) => {
                    const next = prev.map((rr) => [...rr])
                    const current = next[r][c]
                    next[r][c] = current === null ? 0 : current === 0 ? 1 : 0
                    return next
                  })
                }}
                className={`h-14 w-14 rounded border text-lg font-semibold ${
                  locked ? 'bg-gray-100 border-gray-300 text-gray-700' : 'bg-white border-gray-300 hover:bg-gray-50'
                }`}
              >
                {v ?? '·'}
              </button>
            )
          })
        )}
      </div>
    </PuzzleShell>
  )
}
