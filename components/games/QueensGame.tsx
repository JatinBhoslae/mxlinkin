'use client'

import { useEffect, useMemo, useState } from 'react'
import { PuzzleShell } from './PuzzleShell'
import { completePuzzle, getPuzzleState } from '@/lib/games/storage'

const size = 4
const validLayouts = new Set(['1302', '2031'])

export function QueensGame() {
  const [queens, setQueens] = useState<number[]>([])
  const [seconds, setSeconds] = useState(0)
  const [state, setState] = useState(() => getPuzzleState('queens'))

  useEffect(() => {
    const t = setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => clearInterval(t)
  }, [])

  const signature = useMemo(() => {
    if (queens.length !== size) return ''
    return Array.from({ length: size }, (_, r) => queens.findIndex((q) => Math.floor(q / size) === r)).join('')
  }, [queens])

  const solved = validLayouts.has(signature) || state.completed

  useEffect(() => {
    if (solved && !state.completed) setState(completePuzzle('queens', seconds))
  }, [solved, seconds, state.completed])

  const toggle = (index: number) => {
    setQueens((prev) => (prev.includes(index) ? prev.filter((v) => v !== index) : [...prev, index].slice(-4)))
  }

  const reset = () => {
    setQueens([])
    setSeconds(0)
  }

  return (
    <PuzzleShell
      title="Queens"
      subtitle="Place 4 queens so none attack each other."
      completed={solved}
      streak={state.streak}
      timerSeconds={seconds}
      onReset={reset}
    >
      <div className="grid grid-cols-4 w-max border border-gray-300 rounded overflow-hidden">
        {Array.from({ length: size * size }, (_, i) => {
          const r = Math.floor(i / size)
          const c = i % size
          const dark = (r + c) % 2 === 1
          return (
            <button
              key={i}
              onClick={() => toggle(i)}
              className={`h-14 w-14 ${dark ? 'bg-gray-100' : 'bg-white'} border border-gray-200 text-xl`}
            >
              {queens.includes(i) ? '♛' : ''}
            </button>
          )
        })}
      </div>
    </PuzzleShell>
  )
}
