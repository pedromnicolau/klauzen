
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { checkAndIncrementAiUsage } from '@/lib/ai-usage'

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check AI usage limit
    const aiUsageCheck = await checkAndIncrementAiUsage(session.user.id)
    
    if (!aiUsageCheck.allowed) {
      return NextResponse.json({ 
        error: `Você atingiu o limite de ${aiUsageCheck.limit} gerações de IA por mês. Seu limite será resetado no próximo mês. Uso atual: ${aiUsageCheck.currentUsage}/${aiUsageCheck.limit}` 
      }, { status: 429 })
    }

    // Get user profile
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
    })

    if (!user?.age || !user?.weight || !user?.height) {
      return NextResponse.json({ 
        error: 'Complete seu perfil antes de gerar planos alimentares' 
      }, { status: 400 })
    }

    // Get custom request from user
    const body = await request.json()
    const userRequest = body.userRequest || ''

    // Calculate BMR (Basal Metabolic Rate) - using Mifflin-St Jeor equation
    // For simplicity, assuming male. In production, you'd want to store gender.
    const bmr = 10 * user.weight + 6.25 * user.height - 5 * user.age + 5
    let dailyCalories = Math.round(bmr * 1.55) // Moderate activity level

    // Adjust calories based on goal
    if (user.goal === 'emagrecimento') {
      dailyCalories = Math.round(dailyCalories * 0.8) // 20% deficit
    } else if (user.goal === 'ganho-massa') {
      dailyCalories = Math.round(dailyCalories * 1.1) // 10% surplus
    }

    // Prepare prompt for AI
    const prompt = `Você é um nutricionista especializado em criar planos alimentares diários. Crie UM plano alimentar para UM DIA completo, com UMA opção de cada refeição.

PERFIL DO USUÁRIO:
- Idade: ${user.age} anos
- Peso: ${user.weight} kg
- Altura: ${user.height} cm
- Objetivo: ${user.goal}
- Preferência alimentar: ${user.dietPreference}
- Calorias diárias recomendadas: ${dailyCalories} kcal

${userRequest ? `IMPORTANTE: O usuário pediu especificamente: "${userRequest}"\nCrie o plano alimentar de acordo com esse pedido, respeitando as características e necessidades nutricionais do usuário.` : 'Gere um plano alimentar completo e adequado ao perfil do usuário.'}

Retorne APENAS um JSON válido (sem markdown, sem explicações extras) no seguinte formato EXATO:
{
  "planName": "Nome do Plano Alimentar (ex: Dieta Hipertrofia 3000kcal)",
  "macros": {
    "calories": ${dailyCalories},
    "protein": 150,
    "carbs": 200,
    "fats": 60
  },
  "meals": {
    "breakfast": [
      {
        "name": "Café da Manhã",
        "foods": [
          {
            "name": "Pão integral",
            "quantity": 100,
            "unit": "g",
            "calories": 250,
            "protein": 10,
            "carbs": 45,
            "fats": 3
          },
          {
            "name": "Queijo branco",
            "quantity": 50,
            "unit": "g",
            "calories": 100,
            "protein": 15,
            "carbs": 2,
            "fats": 3
          }
        ]
      }
    ],
    "lunch": [
      {
        "name": "Almoço",
        "foods": []
      }
    ],
    "dinner": [
      {
        "name": "Jantar",
        "foods": []
      }
    ],
    "snacks": [
      {
        "name": "Lanche",
        "foods": []
      }
    ]
  }
}

REGRAS OBRIGATÓRIAS:
1. Crie APENAS UMA opção de café da manhã (1 objeto dentro do array breakfast)
2. Crie APENAS UMA opção de almoço (1 objeto dentro do array lunch)
3. Crie APENAS UMA opção de jantar (1 objeto dentro do array dinner)
4. Crie APENAS UMA opção de lanche (1 objeto dentro do array snacks)
5. Cada refeição deve ter 2-5 alimentos diferentes no array "foods"
6. Para CADA alimento, forneça todos os dados nutricionais:
   - name: nome específico do alimento
   - quantity: quantidade numérica
   - unit: "g", "ml" ou "unidades"
   - calories: calorias totais para aquela quantidade
   - protein: proteínas em gramas
   - carbs: carboidratos em gramas
   - fats: gorduras em gramas
7. A soma total de calorias de todos os alimentos deve ser próxima de ${dailyCalories} kcal
8. Distribua as calorias: 25% café, 35% almoço, 30% jantar, 10% lanche
9. Respeite a preferência alimentar: ${user.dietPreference}
10. Calcule macros adequados ao objetivo: ${user.goal}`

    // Call AI API
    const aiResponse = await fetch('https://apps.abacus.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.ABACUSAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'gpt-4.1-mini',
        messages: [
          { role: 'system', content: 'You are a professional nutritionist. Always respond with valid JSON only.' },
          { role: 'user', content: prompt }
        ],
        temperature: 0.7,
        response_format: { type: "json_object" }
      }),
    })

    if (!aiResponse.ok) {
      throw new Error('AI API request failed')
    }

    const aiData = await aiResponse.json()
    const aiContent = aiData.choices[0].message.content

    // Parse AI response
    let mealData
    try {
      // Remove markdown code blocks if present
      const jsonMatch = aiContent.match(/\{[\s\S]*\}/)
      if (jsonMatch) {
        mealData = JSON.parse(jsonMatch[0])
      } else {
        mealData = JSON.parse(aiContent)
      }
    } catch (parseError) {
      console.error('Failed to parse AI response:', aiContent)
      throw new Error('Invalid AI response format')
    }

    // Create meal plan with editable structure (MealItem and Food records)
    const mealPlan = await prisma.meal.create({
      data: {
        userId: session.user.id,
        planName: mealData.planName,
        meals: JSON.stringify({ breakfast: [], lunch: [], dinner: [], snacks: [] }),
        macros: JSON.stringify(mealData.macros || { calories: 0, protein: 0, carbs: 0, fats: 0 }),
      },
    })

    // Create MealItems and Foods for each meal category
    const categories = ['breakfast', 'lunch', 'dinner', 'snacks']
    
    for (const category of categories) {
      const mealsInCategory = mealData.meals?.[category] || []
      
      for (const meal of mealsInCategory) {
        if (!meal.foods || meal.foods.length === 0) continue
        
        // Create MealItem
        const mealItem = await prisma.mealItem.create({
          data: {
            mealId: mealPlan.id,
            name: meal.name || category,
          },
        })

        // Create Food items for this MealItem
        for (const food of meal.foods) {
          await prisma.food.create({
            data: {
              mealItemId: mealItem.id,
              name: food.name || 'Alimento',
              quantity: food.quantity || 0,
              unit: food.unit || 'g',
              calories: food.calories || 0,
              protein: food.protein || 0,
              carbs: food.carbs || 0,
              fats: food.fats || 0,
            },
          })
        }
      }
    }

    // Fetch the complete meal with all relationships
    const completeMeal = await prisma.meal.findUnique({
      where: { id: mealPlan.id },
      include: {
        mealItems: {
          include: {
            foods: true,
          },
        },
      },
    })

    return NextResponse.json(completeMeal)
  } catch (error: any) {
    console.error('Error generating meal plan:', error)
    return NextResponse.json({ 
      error: error.message || 'Internal server error' 
    }, { status: 500 })
  }
}
