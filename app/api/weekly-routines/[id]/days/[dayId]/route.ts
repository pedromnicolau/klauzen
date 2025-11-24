
import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'

// Atualizar treinos e dieta de um dia específico
export async function PUT(
  req: Request,
  { params }: { params: { id: string; dayId: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { workoutIds, mealId } = await req.json()

    // Verificar se a rotina pertence ao usuário
    const routine = await prisma.weeklyRoutine.findFirst({
      where: {
        id: params.id,
        userId: session.user.id,
      },
    })

    if (!routine) {
      return NextResponse.json({ error: 'Routine not found' }, { status: 404 })
    }

    // Verificar se o dia existe
    const day = await prisma.weeklyRoutineDay.findUnique({
      where: { id: params.dayId },
    })

    if (!day || day.routineId !== params.id) {
      return NextResponse.json({ error: 'Day not found' }, { status: 404 })
    }

    // Atualizar dieta se fornecida
    if (mealId !== undefined) {
      if (mealId) {
        // Verificar se a dieta pertence ao usuário
        const meal = await prisma.meal.findFirst({
          where: { id: mealId, userId: session.user.id },
        })
        if (!meal) {
          return NextResponse.json({ error: 'Meal not found' }, { status: 404 })
        }
      }

      await prisma.weeklyRoutineDay.update({
        where: { id: params.dayId },
        data: { mealId: mealId || null },
      })
    }

    // Atualizar treinos se fornecidos
    if (workoutIds !== undefined) {
      // Verificar se todos os treinos pertencem ao usuário
      if (workoutIds.length > 0) {
        const workouts = await prisma.workout.findMany({
          where: {
            id: { in: workoutIds },
            userId: session.user.id,
          },
        })

        if (workouts.length !== workoutIds.length) {
          return NextResponse.json({ error: 'One or more workouts not found' }, { status: 404 })
        }
      }

      // Deletar assignments existentes
      await prisma.workoutAssignment.deleteMany({
        where: { routineDayId: params.dayId },
      })

      // Criar novos assignments
      for (let i = 0; i < workoutIds.length; i++) {
        await prisma.workoutAssignment.create({
          data: {
            routineDayId: params.dayId,
            workoutId: workoutIds[i],
            order: i,
          },
        })
      }
    }

    // Retornar dia atualizado
    const updatedDay = await prisma.weeklyRoutineDay.findUnique({
      where: { id: params.dayId },
      include: {
        meal: {
          select: {
            id: true,
            planName: true,
          },
        },
        workouts: {
          include: {
            workout: {
              select: {
                id: true,
                name: true,
                description: true,
              },
            },
          },
          orderBy: {
            order: 'asc',
          },
        },
      },
    })

    return NextResponse.json(updatedDay)
  } catch (error) {
    console.error('Error updating routine day:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
