
import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'

export async function PUT(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { name, quantity, unit, calories, protein, carbs, fats, order } = await req.json()

    // Verificar se o food pertence a um meal do usuário
    const food = await prisma.food.findFirst({
      where: {
        id: params.id,
        mealItem: {
          meal: { userId: session.user.id },
        },
      },
    })

    if (!food) {
      return NextResponse.json({ error: 'Food not found' }, { status: 404 })
    }

    const updatedFood = await prisma.food.update({
      where: { id: params.id },
      data: {
        ...(name !== undefined && { name }),
        ...(quantity !== undefined && { quantity: parseFloat(quantity) }),
        ...(unit !== undefined && { unit }),
        ...(calories !== undefined && { calories: parseFloat(calories) }),
        ...(protein !== undefined && { protein: protein ? parseFloat(protein) : null }),
        ...(carbs !== undefined && { carbs: carbs ? parseFloat(carbs) : null }),
        ...(fats !== undefined && { fats: fats ? parseFloat(fats) : null }),
        ...(order !== undefined && { order }),
      },
    })

    return NextResponse.json(updatedFood)
  } catch (error) {
    console.error('Error updating food:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Verificar se o food pertence a um meal do usuário
    const food = await prisma.food.findFirst({
      where: {
        id: params.id,
        mealItem: {
          meal: { userId: session.user.id },
        },
      },
    })

    if (!food) {
      return NextResponse.json({ error: 'Food not found' }, { status: 404 })
    }

    await prisma.food.delete({
      where: { id: params.id },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting food:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
