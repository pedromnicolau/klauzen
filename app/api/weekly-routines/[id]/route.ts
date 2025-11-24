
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

    const { name, description, schedule } = await request.json()

    // Verificar se a rotina pertence ao usuário
    const existingRoutine = await prisma.weeklyRoutine.findFirst({
      where: {
        id: params.id,
        userId: session.user.id,
      },
    })

    if (!existingRoutine) {
      return NextResponse.json({ error: 'Rotina não encontrada' }, { status: 404 })
    }

    const updatedRoutine = await prisma.weeklyRoutine.update({
      where: { id: params.id },
      data: {
        name,
        description,
        schedule: JSON.stringify(schedule),
      },
    })

    return NextResponse.json({
      ...updatedRoutine,
      schedule: JSON.parse(updatedRoutine.schedule),
    })
  } catch (error) {
    console.error('Error updating weekly routine:', error)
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

    // Verificar se a rotina pertence ao usuário
    const existingRoutine = await prisma.weeklyRoutine.findFirst({
      where: {
        id: params.id,
        userId: session.user.id,
      },
    })

    if (!existingRoutine) {
      return NextResponse.json({ error: 'Rotina não encontrada' }, { status: 404 })
    }

    await prisma.weeklyRoutine.delete({
      where: { id: params.id },
    })

    return NextResponse.json({ message: 'Rotina excluída com sucesso' })
  } catch (error) {
    console.error('Error deleting weekly routine:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
