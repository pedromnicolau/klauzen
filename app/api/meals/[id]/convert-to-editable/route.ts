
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

    const mealId = params.id

    // Get the meal
    const meal = await prisma.meal.findUnique({
      where: { id: mealId },
      include: {
        mealItems: {
          include: {
            foods: true
          }
        }
      }
    })

    if (!meal) {
      return NextResponse.json({ error: 'Meal not found' }, { status: 404 })
    }

    if (meal.userId !== session.user.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
    }

    // Check if already converted
    if (meal.mealItems.length > 0) {
      return NextResponse.json({ 
        message: 'Already converted',
        mealItems: meal.mealItems 
      })
    }

    // Parse AI-generated meals JSON
    const mealsData = typeof meal.meals === 'string' 
      ? JSON.parse(meal.meals) 
      : meal.meals

    if (!mealsData) {
      return NextResponse.json({ error: 'No meals data found' }, { status: 400 })
    }

    // Convert to editable structure
    const mealCategories = [
      { key: 'breakfast', label: 'Café da Manhã' },
      { key: 'lunch', label: 'Almoço' },
      { key: 'dinner', label: 'Jantar' },
      { key: 'snacks', label: 'Lanches' },
    ]

    let order = 0
    
    for (const category of mealCategories) {
      const items = mealsData[category.key] || []
      
      for (const item of items) {
        // Create meal item for each meal
        const mealItem = await prisma.mealItem.create({
          data: {
            mealId: meal.id,
            name: item.name || category.label,
            order: order++,
          }
        })

        // Check if item has foods array (new format) or is legacy format
        if (item.foods && Array.isArray(item.foods)) {
          // New format: has foods array with detailed nutrients
          for (let i = 0; i < item.foods.length; i++) {
            const food = item.foods[i]
            
            await prisma.food.create({
              data: {
                mealItemId: mealItem.id,
                name: food.name || 'Item sem nome',
                quantity: food.quantity || 100,
                unit: food.unit || 'g',
                calories: food.calories || 0,
                protein: food.protein || 0,
                carbs: food.carbs || 0,
                fats: food.fats || 0,
                order: i,
              }
            })
          }
        } else {
          // Legacy format: item is the food itself
          await prisma.food.create({
            data: {
              mealItemId: mealItem.id,
              name: item.description || item.name || 'Item sem nome',
              quantity: 100, // Default quantity
              unit: 'g',
              calories: item.calories || 0,
              protein: 0,
              carbs: 0,
              fats: 0,
              order: 0,
            }
          })
        }
      }
    }

    // Get updated meal with items
    const updatedMeal = await prisma.meal.findUnique({
      where: { id: mealId },
      include: {
        mealItems: {
          include: {
            foods: {
              orderBy: { order: 'asc' }
            }
          },
          orderBy: { order: 'asc' }
        }
      }
    })

    return NextResponse.json({
      message: 'Converted successfully',
      mealItems: updatedMeal?.mealItems || []
    })
  } catch (error: any) {
    console.error('Error converting meal:', error)
    return NextResponse.json({ 
      error: error.message || 'Internal server error' 
    }, { status: 500 })
  }
}
