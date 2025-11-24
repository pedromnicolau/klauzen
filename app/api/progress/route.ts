
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { Progress } from '@prisma/client'

export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const progress = await prisma.progress.findMany({
      where: { userId: session.user.id },
      orderBy: { date: 'desc' },
    })

    // Parse measurements JSON
    const progressWithParsedData = progress.map((entry: Progress) => ({
      ...entry,
      measurements: typeof entry.measurements === 'string' 
        ? JSON.parse(entry.measurements) 
        : entry.measurements || {},
    }))

    return NextResponse.json(progressWithParsedData)
  } catch (error) {
    console.error('Error fetching progress:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const data = await request.json()

    const progressEntry = await prisma.progress.create({
      data: {
        userId: session.user.id,
        weight: data.weight,
        measurements: JSON.stringify(data.measurements || {}),
        workoutCompleted: data.workoutCompleted || false,
        notes: data.notes,
      },
    })

    return NextResponse.json({
      ...progressEntry,
      measurements: data.measurements || {},
    })
  } catch (error) {
    console.error('Error creating progress entry:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
