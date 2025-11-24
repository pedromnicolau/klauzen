
import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { mealId, name, order, foods } = await req.json()

    // Verificar se o meal pertence ao usuário
    const meal = await prisma.meal.findFirst({
      where: { id: mealId, userId: session.user.id },
    })

    if (!meal) {
      return NextResponse.json({ error: 'Meal not found' }, { status: 404 })
    }

    // Criar meal item com foods
    const mealItem = await prisma.mealItem.create({
      data: {
        mealId,
        name,
        order: order || 0,
        foods: {
          create: foods?.map((food: any, idx: number) => ({
            name: food.name,
            quantity: food.quantity,
            unit: food.unit || 'g',
            calories: food.calories,
            protein: food.protein || null,
            carbs: food.carbs || null,
            fats: food.fats || null,
            order: idx,
          })) || [],
        },
      },
      include: {
        foods: {
          orderBy: { order: 'asc' },
        },
      },
    })

    return NextResponse.json(mealItem)
  } catch (error) {
    console.error('Error creating meal item:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    const mealId = searchParams.get('mealId')

    if (!mealId) {
      return NextResponse.json({ error: 'mealId is required' }, { status: 400 })
    }

    // Verificar se o meal pertence ao usuário
    const meal = await prisma.meal.findFirst({
      where: { id: mealId, userId: session.user.id },
    })

    if (!meal) {
      return NextResponse.json({ error: 'Meal not found' }, { status: 404 })
    }

    const mealItems = await prisma.mealItem.findMany({
      where: { mealId },
      include: {
        foods: {
          orderBy: { order: 'asc' },
        },
      },
      orderBy: { order: 'asc' },
    })

    return NextResponse.json(mealItems)
  } catch (error) {
    console.error('Error fetching meal items:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
