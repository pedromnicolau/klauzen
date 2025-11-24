
import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { Meal } from '@prisma/client'

export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const meals = await prisma.meal.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: 'desc' },
    })

    // Parse JSON fields
    const mealsWithParsedData = meals.map((meal: Meal) => ({
      ...meal,
      meals: typeof meal.meals === 'string' ? JSON.parse(meal.meals) : meal.meals,
      macros: typeof meal.macros === 'string' ? JSON.parse(meal.macros) : meal.macros,
    }))

    return NextResponse.json(mealsWithParsedData)
  } catch (error) {
    console.error('Error fetching meals:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { planName, meals, macros } = await req.json()

    if (!planName) {
      return NextResponse.json({ error: 'Plan name is required' }, { status: 400 })
    }

    const meal = await prisma.meal.create({
      data: {
        userId: session.user.id,
        planName,
        meals: JSON.stringify(meals || {}),
        macros: JSON.stringify(macros || {}),
      },
    })

    return NextResponse.json(meal)
  } catch (error) {
    console.error('Error creating meal:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
