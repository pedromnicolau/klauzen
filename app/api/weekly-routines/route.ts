
import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { WeeklyRoutine } from '@prisma/client'

export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const routines = await prisma.weeklyRoutine.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: 'desc' },
    })

    // Parse schedule JSON
    const routinesWithParsedSchedule = routines.map((routine: WeeklyRoutine) => ({
      ...routine,
      schedule: typeof routine.schedule === 'string' 
        ? JSON.parse(routine.schedule) 
        : routine.schedule,
    }))

    return NextResponse.json(routinesWithParsedSchedule)
  } catch (error) {
    console.error('Error fetching weekly routines:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { name, description, schedule } = await request.json()

    if (!name || !schedule) {
      return NextResponse.json(
        { error: 'Nome e programação são obrigatórios' },
        { status: 400 }
      )
    }

    const newRoutine = await prisma.weeklyRoutine.create({
      data: {
        userId: session.user.id,
        name,
        description,
        schedule: JSON.stringify(schedule),
      },
    })

    return NextResponse.json({
      ...newRoutine,
      schedule: JSON.parse(newRoutine.schedule),
    })
  } catch (error) {
    console.error('Error creating weekly routine:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
