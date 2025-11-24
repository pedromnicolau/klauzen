
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'

export const dynamic = 'force-dynamic'

// GET: Obter conclusões de refeições do dia atual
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

    const completions = await prisma.mealCompletion.findMany({
      where: {
        userId: session.user.id,
        date: {
          gte: today,
          lt: tomorrow,
        },
      },
      include: {
        mealItem: {
          include: {
            meal: true,
          },
        },
      },
      orderBy: {
        date: 'desc',
      },
    })

    return NextResponse.json({ completions })
  } catch (error) {
    console.error('Error fetching meal completions:', error)
    return NextResponse.json(
      { error: 'Erro ao buscar conclusões de refeições' },
      { status: 500 }
    )
  }
}

// POST: Registrar conclusão de refeição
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
    const { mealItemId } = body

    if (!mealItemId) {
      return NextResponse.json(
        { error: 'ID da refeição é obrigatório' },
        { status: 400 }
      )
    }

    // Verificar se a refeição existe e pertence ao usuário
    const mealItem = await prisma.mealItem.findFirst({
      where: {
        id: mealItemId,
        meal: {
          userId: session.user.id,
        },
      },
    })

    if (!mealItem) {
      return NextResponse.json(
        { error: 'Refeição não encontrada' },
        { status: 404 }
      )
    }

    const completion = await prisma.mealCompletion.create({
      data: {
        userId: session.user.id,
        mealItemId,
      },
      include: {
        mealItem: {
          include: {
            meal: true,
          },
        },
      },
    })

    return NextResponse.json(completion, { status: 201 })
  } catch (error) {
    console.error('Error creating meal completion:', error)
    return NextResponse.json(
      { error: 'Erro ao registrar conclusão' },
      { status: 500 }
    )
  }
}

// DELETE: Remover conclusão de refeição (para marcar como não realizada)
export async function DELETE(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Não autorizado' },
        { status: 401 }
      )
    }

    const { searchParams } = new URL(req.url)
    const mealItemId = searchParams.get('mealItemId')

    if (!mealItemId) {
      return NextResponse.json(
        { error: 'ID da refeição é obrigatório' },
        { status: 400 }
      )
    }

    // Buscar conclusões do dia atual para este mealItem
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)

    await prisma.mealCompletion.deleteMany({
      where: {
        userId: session.user.id,
        mealItemId,
        date: {
          gte: today,
          lt: tomorrow,
        },
      },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting meal completion:', error)
    return NextResponse.json(
      { error: 'Erro ao remover conclusão' },
      { status: 500 }
    )
  }
}
