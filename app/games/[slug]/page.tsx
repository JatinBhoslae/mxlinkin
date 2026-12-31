import { notFound } from 'next/navigation'
import { PUZZLES } from '@/lib/games/catalog'
import { ZipGame } from '@/components/games/ZipGame'
import { MiniGame } from '@/components/games/MiniGame'
import { SudokuGame } from '@/components/games/SudokuGame'
import { TangoGame } from '@/components/games/TangoGame'
import { QueensGame } from '@/components/games/QueensGame'
import { CrossclimbGame } from '@/components/games/CrossclimbGame'
import { PinpointGame } from '@/components/games/PinpointGame'

const components = {
  zip: ZipGame,
  mini: MiniGame,
  sudoku: SudokuGame,
  tango: TangoGame,
  queens: QueensGame,
  crossclimb: CrossclimbGame,
  pinpoint: PinpointGame,
} as const

export default async function PuzzlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const puzzle = PUZZLES.find((p) => p.slug === slug)
  if (!puzzle || !(slug in components)) notFound()

  const Game = components[slug as keyof typeof components]

  return (
    <div className="max-w-3xl w-full mx-auto">
        <Game />
    </div>
  )
}
