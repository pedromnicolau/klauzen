
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { planName, meals, macros } = await request.json()

    // Verificar se a dieta pertence ao usuário
    const existingMeal = await prisma.meal.findFirst({
      where: {
        id: params.id,
        userId: session.user.id,
      },
    })

    if (!existingMeal) {
      return NextResponse.json({ error: 'Dieta não encontrada' }, { status: 404 })
    }

    const updatedMeal = await prisma.meal.update({
      where: { id: params.id },
      data: {
        planName,
        meals: JSON.stringify(meals),
        macros: JSON.stringify(macros),
      },
    })

    return NextResponse.json({
      ...updatedMeal,
      meals: JSON.parse(updatedMeal.meals),
      macros: JSON.parse(updatedMeal.macros),
    })
  } catch (error) {
    console.error('Error updating meal:', error)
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

    // Verificar se a dieta pertence ao usuário
    const existingMeal = await prisma.meal.findFirst({
      where: {
        id: params.id,
        userId: session.user.id,
      },
    })

    if (!existingMeal) {
      return NextResponse.json({ error: 'Dieta não encontrada' }, { status: 404 })
    }

    await prisma.meal.delete({
      where: { id: params.id },
    })

    return NextResponse.json({ message: 'Dieta excluída com sucesso' })
  } catch (error) {
    console.error('Error deleting meal:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
