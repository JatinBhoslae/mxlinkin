'use client'

import { useEffect, useMemo, useState } from 'react'
import { PuzzleShell } from './PuzzleShell'
import { completePuzzle, getPuzzleState } from '@/lib/games/storage'

const options = ['Networking', 'Hiring', 'Open to Work', 'Analytics']
const answer = 'Open to Work'

export function PinpointGame() {
  const [choice, setChoice] = useState<string | null>(null)
  const [seconds, setSeconds] = useState(0)
  const [state, setState] = useState(() => getPuzzleState('pinpoint'))

  useEffect(() => {
    const t = setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => clearInterval(t)
  }, [])

  const solved = useMemo(() => choice === answer || state.completed, [choice, state.completed])

  useEffect(() => {
    if (solved && !state.completed) setState(completePuzzle('pinpoint', seconds))
  }, [solved, seconds, state.completed])

  const reset = () => {
    setChoice(null)
    setSeconds(0)
  }

  return (
    <PuzzleShell
      title="Pinpoint"
      subtitle="Pick the option that best matches the clue: #LETRECRUITERSKNOW"
      completed={solved}
      streak={state.streak}
      timerSeconds={seconds}
      onReset={reset}
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {options.map((option) => {
          const isSelected = choice === option
          return (
            <button
              key={option}
              onClick={() => setChoice(option)}
              className={`rounded-lg border px-4 py-3 text-left text-sm transition ${
                isSelected ? 'border-blue-500 bg-blue-50' : 'border-gray-200 bg-white hover:bg-gray-50'
              }`}
            >
              {option}
            </button>
          )
        })}
      </div>
    </PuzzleShell>
  )
}
