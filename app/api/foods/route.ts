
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

    const { mealItemId, name, quantity, unit, calories, protein, carbs, fats, order } = await req.json()

    // Verificar se o meal item pertence a um meal do usuário
    const mealItem = await prisma.mealItem.findFirst({
      where: {
        id: mealItemId,
        meal: { userId: session.user.id },
      },
    })

    if (!mealItem) {
      return NextResponse.json({ error: 'Meal item not found' }, { status: 404 })
    }

    const food = await prisma.food.create({
      data: {
        mealItemId,
        name,
        quantity: parseFloat(quantity),
        unit: unit || 'g',
        calories: parseFloat(calories),
        protein: protein ? parseFloat(protein) : null,
        carbs: carbs ? parseFloat(carbs) : null,
        fats: fats ? parseFloat(fats) : null,
        order: order || 0,
      },
    })

    return NextResponse.json(food)
  } catch (error) {
    console.error('Error creating food:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
