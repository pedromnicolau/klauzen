
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'

export const dynamic = 'force-dynamic'

// GET: Obter total de água do dia atual
export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Não autorizado' },
        { status: 401 }
      )
    }

    // Buscar registros do dia atual
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)

    const intakes = await prisma.waterIntake.findMany({
      where: {
        userId: session.user.id,
        date: {
          gte: today,
          lt: tomorrow,
        },
      },
      orderBy: {
        date: 'desc',
      },
    })

    // Calcular total do dia
    const totalToday = intakes.reduce((sum, intake) => sum + intake.amount, 0)

    return NextResponse.json({
      totalToday,
      intakes,
    })
  } catch (error) {
    console.error('Error fetching water intake:', error)
    return NextResponse.json(
      { error: 'Erro ao buscar registros de água' },
      { status: 500 }
    )
  }
}

// POST: Adicionar registro de água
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
    const { amount, notes } = body

    if (typeof amount !== 'number') {
      return NextResponse.json(
        { error: 'Quantidade é obrigatória' },
        { status: 400 }
      )
    }

    const intake = await prisma.waterIntake.create({
      data: {
        userId: session.user.id,
        amount,
        notes,
      },
    })

    return NextResponse.json(intake, { status: 201 })
  } catch (error) {
    console.error('Error creating water intake:', error)
    return NextResponse.json(
      { error: 'Erro ao registrar água' },
      { status: 500 }
    )
  }
}
