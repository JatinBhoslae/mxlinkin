import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
  }

  try {
    const { quizId, answers } = await req.json()

    const quiz = await prisma.$queryRaw<any[]>`
      SELECT * FROM "Quiz" WHERE "id" = ${quizId}::uuid
    `

    if (!quiz[0]) {
      return NextResponse.json(
        { error: 'Quiz not found' },
        { status: 404 })
    }

    const quizData = quiz[0]
    const questions = quizData.questions as any[]
    
    let score = 0
    const results = questions.map((q: any, index: number) => {
      const userAnswer = answers[index]
      const correct = userAnswer === q.correctAnswer
      if (correct) score++

      return {
        questionIndex: index,
        question: q.question,
        userAnswer,
        correctAnswer: q.correctAnswer,
        correct
      }
    })

    const passed = (score / questions.length) >= (quizData.passingScore || 0.7)

    // Update enrollment progress if passed
    if (passed) {
      await prisma.$executeRaw`
        UPDATE "CourseProgress"
        SET "completedLessons" = array_append("completedLessons", ${quizData.lessonId}::uuid)
        WHERE "userId" = ${session.user.id}::uuid
        AND "courseId" = (SELECT "courseId" FROM "Lesson" WHERE "id" = ${quizData.lessonId}::uuid)
        AND NOT (${quizData.lessonId}::uuid = ANY("completedLessons"))
      `
    }

    return NextResponse.json({
      score,
      total: questions.length,
      percentage: (score / questions.length) * 100,
      passed,
      results
    })
  } catch (error) {
    console.error('Quiz submission error:', error)
    return NextResponse.json(
        { error: 'Failed to grade quiz' },
        { status: 500 })
  }
}
