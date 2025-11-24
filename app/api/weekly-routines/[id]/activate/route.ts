
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'

export async function POST(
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

    // Desativar todas as outras rotinas do usuário
    await prisma.weeklyRoutine.updateMany({
      where: {
        userId: session.user.id,
        isActive: true,
      },
      data: {
        isActive: false,
      },
    })

    // Ativar a rotina selecionada
    const activatedRoutine = await prisma.weeklyRoutine.update({
      where: { id: params.id },
      data: {
        isActive: true,
      },
    })

    return NextResponse.json({
      ...activatedRoutine,
      schedule: JSON.parse(activatedRoutine.schedule),
    })
  } catch (error) {
    console.error('Error activating weekly routine:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
