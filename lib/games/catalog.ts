export type PuzzleSlug =
  | 'zip'
  | 'mini'
  | 'sudoku'
  | 'tango'
  | 'queens'
  | 'crossclimb'
  | 'pinpoint'

export interface PuzzleMeta {
  slug: PuzzleSlug
  name: string
  shortName: string
  difficulty: 'Easy' | 'Medium' | 'Hard'
  eta: string
  description: string
}

export const PUZZLES: PuzzleMeta[] = [
  {
    slug: 'zip',
    name: 'Zip',
    shortName: 'Zip',
    difficulty: 'Easy',
    eta: '2 min',
    description: 'Tap numbers in order as quickly as possible.',
  },
  {
    slug: 'mini',
    name: 'Mini',
    shortName: 'Mini',
    difficulty: 'Easy',
    eta: '3 min',
    description: 'Solve a tiny clue-and-answer puzzle.',
  },
  {
    slug: 'sudoku',
    name: 'Sudoku',
    shortName: 'Sudoku',
    difficulty: 'Medium',
    eta: '5 min',
    description: 'Fill the 4x4 grid: each row and column contains 1-4.',
  },
  {
    slug: 'tango',
    name: 'Tango',
    shortName: 'Tango',
    difficulty: 'Medium',
    eta: '4 min',
    description: 'Balance 0s and 1s with no triples in any row or column.',
  },
  {
    slug: 'queens',
    name: 'Queens',
    shortName: 'Queens',
    difficulty: 'Medium',
    eta: '4 min',
    description: 'Place 4 queens so none attack each other.',
  },
  {
    slug: 'crossclimb',
    name: 'Crossclimb',
    shortName: 'Crossclimb',
    difficulty: 'Hard',
    eta: '6 min',
    description: 'Bridge two words by changing one letter each step.',
  },
  {
    slug: 'pinpoint',
    name: 'Pinpoint',
    shortName: 'Pinpoint',
    difficulty: 'Hard',
    eta: '4 min',
    description: 'Guess the category from progressively revealed clues.',
  },
]

export const puzzleBySlug = (slug: string) =>
  PUZZLES.find((p) => p.slug === slug)
