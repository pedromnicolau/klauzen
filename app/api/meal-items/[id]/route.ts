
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

    const { name, order } = await req.json()

    // Verificar se o meal item pertence a um meal do usuário
    const mealItem = await prisma.mealItem.findFirst({
      where: {
        id: params.id,
        meal: { userId: session.user.id },
      },
    })

    if (!mealItem) {
      return NextResponse.json({ error: 'Meal item not found' }, { status: 404 })
    }

    const updatedMealItem = await prisma.mealItem.update({
      where: { id: params.id },
      data: {
        ...(name !== undefined && { name }),
        ...(order !== undefined && { order }),
      },
      include: {
        foods: {
          orderBy: { order: 'asc' },
        },
      },
    })

    return NextResponse.json(updatedMealItem)
  } catch (error) {
    console.error('Error updating meal item:', error)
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

    // Verificar se o meal item pertence a um meal do usuário
    const mealItem = await prisma.mealItem.findFirst({
      where: {
        id: params.id,
        meal: { userId: session.user.id },
      },
    })

    if (!mealItem) {
      return NextResponse.json({ error: 'Meal item not found' }, { status: 404 })
    }

    await prisma.mealItem.delete({
      where: { id: params.id },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting meal item:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
