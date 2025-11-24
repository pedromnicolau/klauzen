
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'

export const dynamic = 'force-dynamic'

// GET: Obter conclusões de treinos do dia atual
export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Não autorizado' },
        { status: 401 }
      )
    }

    // Buscar conclusões do dia atual
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)

    const completions = await prisma.workoutCompletion.findMany({
      where: {
        userId: session.user.id,
        date: {
          gte: today,
          lt: tomorrow,
        },
      },
      include: {
        workout: true,
      },
      orderBy: {
        date: 'desc',
      },
    })

    return NextResponse.json({ completions })
  } catch (error) {
    console.error('Error fetching workout completions:', error)
    return NextResponse.json(
      { error: 'Erro ao buscar conclusões de treinos' },
      { status: 500 }
    )
  }
}

// POST: Registrar conclusão de treino
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Não autorizado' },
        { status: 401 }
      )
    }

    const body = await req.json()
    const { workoutId, notes } = body

    if (!workoutId) {
      return NextResponse.json(
        { error: 'ID do treino é obrigatório' },
        { status: 400 }
      )
    }

    // Verificar se o treino existe e pertence ao usuário
    const workout = await prisma.workout.findFirst({
      where: {
        id: workoutId,
        userId: session.user.id,
      },
    })

    if (!workout) {
      return NextResponse.json(
        { error: 'Treino não encontrado' },
        { status: 404 }
      )
    }

    const completion = await prisma.workoutCompletion.create({
      data: {
        userId: session.user.id,
        workoutId,
        notes,
      },
      include: {
        workout: true,
      },
    })

    return NextResponse.json(completion, { status: 201 })
  } catch (error) {
    console.error('Error creating workout completion:', error)
    return NextResponse.json(
      { error: 'Erro ao registrar conclusão' },
      { status: 500 }
    )
  }
}
