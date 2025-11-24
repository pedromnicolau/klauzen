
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

    // Verificar se a rotina pertence ao usuário
    const routine = await prisma.weeklyRoutine.findFirst({
      where: {
        id: params.id,
        userId: session.user.id,
      },
    })

    if (!routine) {
      return NextResponse.json({ error: 'Rotina não encontrada' }, { status: 404 })
    }

    const days = await prisma.weeklyRoutineDay.findMany({
      where: { routineId: params.id },
      include: {
        meal: true,
        workouts: {
          include: {
            workout: {
              include: {
                exercisesList: {
                  orderBy: { order: 'asc' },
                },
              },
            },
          },
          orderBy: { order: 'asc' },
        },
      },
    })

    return NextResponse.json(days)
  } catch (error) {
    console.error('Error fetching routine days:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { dayOfWeek, mealId, workoutIds } = await request.json()

    // Verificar se a rotina pertence ao usuário
    const routine = await prisma.weeklyRoutine.findFirst({
      where: {
        id: params.id,
        userId: session.user.id,
      },
    })

    if (!routine) {
      return NextResponse.json({ error: 'Rotina não encontrada' }, { status: 404 })
    }

    // Criar ou atualizar o dia
    const existingDay = await prisma.weeklyRoutineDay.findFirst({
      where: {
        routineId: params.id,
        dayOfWeek,
      },
    })

    let day: { id: string }
    if (existingDay) {
      // Atualizar
      day = await prisma.weeklyRoutineDay.update({
        where: { id: existingDay.id },
        data: {
          mealId: mealId || null,
        },
      })

      // Remover workout assignments antigos
      await prisma.workoutAssignment.deleteMany({
        where: { routineDayId: day.id },
      })
    } else {
      // Criar novo
      day = await prisma.weeklyRoutineDay.create({
        data: {
          routineId: params.id,
          dayOfWeek,
          mealId: mealId || null,
        },
      })
    }

    // Adicionar novos workout assignments
    if (workoutIds && workoutIds.length > 0) {
      await Promise.all(
        workoutIds.map((workoutId: string, index: number) =>
          prisma.workoutAssignment.create({
            data: {
              routineDayId: day.id,
              workoutId,
              order: index,
            },
          })
        )
      )
    }

    // Retornar o dia completo
    const updatedDay = await prisma.weeklyRoutineDay.findUnique({
      where: { id: day.id },
      include: {
        meal: true,
        workouts: {
          include: {
            workout: {
              include: {
                exercisesList: {
                  orderBy: { order: 'asc' },
                },
              },
            },
          },
          orderBy: { order: 'asc' },
        },
      },
    })

    return NextResponse.json(updatedDay)
  } catch (error) {
    console.error('Error creating/updating routine day:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
