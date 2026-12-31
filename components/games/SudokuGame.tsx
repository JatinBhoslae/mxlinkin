'use client'

import { useEffect, useState } from 'react'
import { PuzzleShell } from './PuzzleShell'
import { completePuzzle, getPuzzleState } from '@/lib/games/storage'

const solution = [
  [1, 2, 3, 4],
  [3, 4, 1, 2],
  [2, 1, 4, 3],
  [4, 3, 2, 1],
]

const initial = [
  [1, 0, 0, 4],
  [0, 4, 1, 0],
  [2, 0, 0, 3],
  [0, 3, 2, 0],
]

export function SudokuGame() {
  const [grid, setGrid] = useState<number[][]>(() => initial.map((r) => [...r]))
  const [seconds, setSeconds] = useState(0)
  const [state, setState] = useState(() => getPuzzleState('sudoku'))

  useEffect(() => {
    const t = setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => clearInterval(t)
  }, [])

  const solved = grid.every((row, r) => row.every((v, c) => v === solution[r][c])) || state.completed

  useEffect(() => {
    if (solved && !state.completed) setState(completePuzzle('sudoku', seconds))
  }, [solved, seconds, state.completed])

  const reset = () => {
    setGrid(initial.map((r) => [...r]))
    setSeconds(0)
  }

  return (
    <PuzzleShell
      title="Sudoku"
      subtitle="Fill each row and column with numbers 1-4."
      completed={solved}
      streak={state.streak}
      timerSeconds={seconds}
      onReset={reset}
    >
      <div className="grid grid-cols-4 gap-2 max-w-xs">
        {grid.map((row, r) =>
          row.map((v, c) => {
            const locked = initial[r][c] !== 0
            return (
              <input
                key={`${r}-${c}`}
                value={v || ''}
                maxLength={1}
                disabled={locked}
                onChange={(e) => {
                  const num = Number(e.target.value)
                  if (!Number.isInteger(num) || num < 1 || num > 4) return
                  setGrid((prev) => {
                    const next = prev.map((rr) => [...rr])
                    next[r][c] = num
                    return next
                  })
                }}
                className={`h-14 w-14 text-center text-lg rounded border ${
                  locked ? 'bg-gray-100 border-gray-300 font-semibold' : 'bg-white border-gray-300'
                }`}
              />
            )
          })
        )}
      </div>
    </PuzzleShell>
  )
}
