
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Buscar o treino do usuário
    const workout = await prisma.workout.findFirst({
      where: {
        id: params.id,
        userId: session.user.id,
      },
    })

    if (!workout) {
      return NextResponse.json({ error: 'Treino não encontrado' }, { status: 404 })
    }

    // Parse JSON fields
    return NextResponse.json({
      ...workout,
      exercises: typeof workout.exercises === 'string' 
        ? JSON.parse(workout.exercises) 
        : workout.exercises,
      restBetweenExercises: typeof workout.restBetweenExercises === 'string'
        ? JSON.parse(workout.restBetweenExercises || '[]')
        : workout.restBetweenExercises || [],
    })
  } catch (error) {
    console.error('Error fetching workout:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { name, description, exercises, restBetweenExercises } = await request.json()

    // Verificar se o treino pertence ao usuário
    const existingWorkout = await prisma.workout.findFirst({
      where: {
        id: params.id,
        userId: session.user.id,
      },
    })

    if (!existingWorkout) {
      return NextResponse.json({ error: 'Treino não encontrado' }, { status: 404 })
    }

    // Processar restBetweenExercises corretamente
    let restBetweenExercisesJson = existingWorkout.restBetweenExercises
    if (restBetweenExercises !== undefined) {
      if (Array.isArray(restBetweenExercises)) {
        // Se for array, filtrar valores inválidos e converter para JSON
        const validRest = restBetweenExercises.filter(
          (rest) => rest !== null && rest !== undefined && typeof rest === 'number' && !isNaN(rest)
        )
        restBetweenExercisesJson = JSON.stringify(validRest)
      } else if (typeof restBetweenExercises === 'string') {
        // Se já for string, usar diretamente (mas validar o JSON)
        try {
          JSON.parse(restBetweenExercises)
          restBetweenExercisesJson = restBetweenExercises
        } catch {
          restBetweenExercisesJson = '[]'
        }
      } else {
        restBetweenExercisesJson = '[]'
      }
    }

    const updatedWorkout = await prisma.workout.update({
      where: { id: params.id },
      data: {
        name,
        description,
        exercises: JSON.stringify(exercises),
        restBetweenExercises: restBetweenExercisesJson,
      },
    })

    return NextResponse.json({
      ...updatedWorkout,
      exercises: JSON.parse(updatedWorkout.exercises),
      restBetweenExercises: JSON.parse(updatedWorkout.restBetweenExercises || '[]'),
    })
  } catch (error) {
    console.error('Error updating workout:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Verificar se o treino pertence ao usuário
    const existingWorkout = await prisma.workout.findFirst({
      where: {
        id: params.id,
        userId: session.user.id,
      },
    })

    if (!existingWorkout) {
      return NextResponse.json({ error: 'Treino não encontrado' }, { status: 404 })
    }

    await prisma.workout.delete({
      where: { id: params.id },
    })

    return NextResponse.json({ message: 'Treino excluído com sucesso' })
  } catch (error) {
    console.error('Error deleting workout:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
