import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { Workout } from '@prisma/client'

export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const workouts = await prisma.workout.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: { completions: true }
        }
      }
    })

    // Parse exercises JSON, restBetweenExercises JSON and include completion count
    const workoutsWithParsedExercises = workouts.map((workout: any) => ({
      ...workout,
      exercises: typeof workout.exercises === 'string' 
        ? JSON.parse(workout.exercises) 
        : workout.exercises,
      restBetweenExercises: typeof workout.restBetweenExercises === 'string'
        ? JSON.parse(workout.restBetweenExercises || '[]')
        : workout.restBetweenExercises || [],
      completionCount: workout._count?.completions || 0,
      _count: undefined, // Remove _count from response
    }))

    return NextResponse.json(workoutsWithParsedExercises)
  } catch (error) {
    console.error('Error fetching workouts:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    // Log para debug
    console.log('POST /api/workouts body:', JSON.stringify(body))
    let { name, description, exercises, restBetweenExercises } = body

    // Garantir que name seja string não vazia
    if (typeof name !== 'string') name = ''
    name = name.trim()
    if (!name) {
      name = 'Treino sem nome'
    }

    // Garantir que description nunca seja undefined
    let safeDescription = ''
    if (typeof description === 'string' && description.trim()) {
      safeDescription = description.trim()
    }

    // Garantir que exercises seja sempre uma string JSON válida
    let exercisesJson = '[]'
    if (Array.isArray(exercises)) {
      exercisesJson = JSON.stringify(exercises)
    } else if (typeof exercises === 'string') {
      try {
        JSON.parse(exercises)
        exercisesJson = exercises
      } catch {
        exercisesJson = '[]'
      }
    }

    // Processar restBetweenExercises corretamente
    let restBetweenExercisesJson = '[]'
    if (restBetweenExercises) {
      if (Array.isArray(restBetweenExercises)) {
        const validRest = restBetweenExercises.filter(
          (rest) => rest !== null && rest !== undefined && typeof rest === 'number' && !isNaN(rest)
        )
        restBetweenExercisesJson = JSON.stringify(validRest)
      } else if (typeof restBetweenExercises === 'string') {
        try {
          JSON.parse(restBetweenExercises)
          restBetweenExercisesJson = restBetweenExercises
        } catch {
          restBetweenExercisesJson = '[]'
        }
      }
    }

    // Create workout
    const workout = await prisma.workout.create({
      data: {
        userId: session.user.id,
        name,
        description: safeDescription,
        exercises: exercisesJson,
        restBetweenExercises: restBetweenExercisesJson,
      },
    })

    return NextResponse.json(workout)
  } catch (error) {
    console.error('Error creating workout:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
