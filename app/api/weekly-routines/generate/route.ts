
import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { checkAndIncrementAiUsage } from '@/lib/ai-usage'

const daysOfWeek = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { userRequest, conversationHistory, confirmed } = await request.json()

    // Obter dados do perfil do usuário
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
    })

    if (!user?.age || !user?.weight || !user?.height) {
      return NextResponse.json({ 
        error: 'Complete seu perfil antes de gerar rotinas semanais' 
      }, { status: 400 })
    }

    // Check AI usage limit
    const aiUsageCheck = await checkAndIncrementAiUsage(session.user.id)
    
    if (!aiUsageCheck.allowed) {
      return NextResponse.json({ 
        error: `Você atingiu o limite de ${aiUsageCheck.limit} gerações de IA por mês. Seu limite será resetado no próximo mês. Uso atual: ${aiUsageCheck.currentUsage}/${aiUsageCheck.limit}` 
      }, { status: 429 })
    }

    // Buscar treinos e dietas existentes do usuário
    const existingWorkouts = await prisma.workout.findMany({
      where: { userId: session.user.id },
      select: { id: true, name: true, description: true },
    })

    const existingMeals = await prisma.meal.findMany({
      where: { userId: session.user.id },
      select: { id: true, planName: true },
    })

    // Calcular BMR para determinar necessidades calóricas
    const bmr = 10 * user.weight + 6.25 * user.height - 5 * user.age + 5
    let dailyCalories = Math.round(bmr * 1.55)

    if (user.goal === 'emagrecimento') {
      dailyCalories = Math.round(dailyCalories * 0.8)
    } else if (user.goal === 'ganho-massa') {
      dailyCalories = Math.round(dailyCalories * 1.1)
    }

    const userContext = `
PERFIL DO USUÁRIO:
- Idade: ${user.age} anos
- Peso: ${user.weight} kg
- Altura: ${user.height} cm
- Objetivo: ${user.goal}
- Nível de condicionamento: ${user.fitnessLevel}
- Preferência alimentar: ${user.dietPreference}
- Calorias diárias recomendadas: ${dailyCalories} kcal

TREINOS JÁ EXISTENTES (${existingWorkouts.length}):
${existingWorkouts.length > 0 ? existingWorkouts.map(w => `- ID: ${w.id}, Nome: ${w.name}`).join('\n') : 'Nenhum treino cadastrado ainda'}

DIETAS JÁ EXISTENTES (${existingMeals.length}):
${existingMeals.length > 0 ? existingMeals.map(m => `- ID: ${m.id}, Nome: ${m.planName}`).join('\n') : 'Nenhuma dieta cadastrada ainda'}
`

    const systemPrompt = `Você é um especialista em montagem de rotinas semanais completas, incluindo treinos E nutrição.

${userContext}

SOLICITAÇÃO DO USUÁRIO: "${userRequest}"

Sua tarefa é criar uma ROTINA SEMANAL COMPLETA (Segunda a Domingo) com treinos e nutrição.

IMPORTANTE: 
- SEMPRE crie novos treinos e dietas, mesmo que existam treinos/dietas no sistema
- Crie treinos específicos e bem estruturados de acordo com o objetivo do usuário
- Crie planos alimentares adequados às necessidades calóricas
- CADA DIA DA SEMANA DEVE TER PELO MENOS UM TREINO (não pode ter dias sem treino)
- CADA DIA DA SEMANA DEVE TER UMA DIETA

RETORNE APENAS UM JSON VÁLIDO neste formato EXATO:
{
  "name": "Nome da Rotina Semanal",
  "description": "Descrição breve da rotina",
  "needsNewWorkouts": true,
  "needsNewMeals": true,
  "workoutsToCreate": [
    {
      "name": "Treino A - Peitoral e Tríceps",
      "description": "Treino focado em peito e tríceps",
      "targetMuscles": "Peitoral, Tríceps"
    },
    {
      "name": "Treino B - Costas e Bíceps",
      "description": "Treino focado em costas e bíceps",
      "targetMuscles": "Costas, Bíceps"
    },
    {
      "name": "Treino C - Pernas",
      "description": "Treino focado em membros inferiores",
      "targetMuscles": "Quadríceps, Posteriores, Glúteos"
    },
    {
      "name": "Treino D - Ombros",
      "description": "Treino focado em deltoides",
      "targetMuscles": "Ombros, Trapézio"
    },
    {
      "name": "Treino E - Cardio e Core",
      "description": "Treino aeróbico e abdominal",
      "targetMuscles": "Abdômen, Cardiovascular"
    }
  ],
  "mealsToCreate": [
    {
      "planName": "Dieta ${user.goal === 'emagrecimento' ? 'Emagrecimento' : user.goal === 'ganho-massa' ? 'Hipertrofia' : 'Manutenção'} ${dailyCalories}kcal",
      "targetCalories": ${dailyCalories},
      "description": "Plano alimentar diário adequado ao objetivo de ${user.goal}"
    }
  ],
  "days": {
    "monday": {
      "workoutIds": ["CREATE_0"],
      "mealId": "CREATE_0"
    },
    "tuesday": {
      "workoutIds": ["CREATE_1"],
      "mealId": "CREATE_0"
    },
    "wednesday": {
      "workoutIds": ["CREATE_2"],
      "mealId": "CREATE_0"
    },
    "thursday": {
      "workoutIds": ["CREATE_3"],
      "mealId": "CREATE_0"
    },
    "friday": {
      "workoutIds": ["CREATE_4"],
      "mealId": "CREATE_0"
    },
    "saturday": {
      "workoutIds": ["CREATE_0"],
      "mealId": "CREATE_0"
    },
    "sunday": {
      "workoutIds": ["CREATE_1"],
      "mealId": "CREATE_0"
    }
  }
}

REGRAS OBRIGATÓRIAS:
1. Crie SEMPRE entre 5-7 treinos diferentes em workoutsToCreate (um tipo para cada dia)
2. Crie SEMPRE 1 plano alimentar em mealsToCreate
3. Use "CREATE_0", "CREATE_1", "CREATE_2", etc. para referenciar os treinos/dietas que você está criando
4. TODOS OS 7 DIAS devem ter pelo menos 1 treino em workoutIds (NUNCA deixe workoutIds vazio [])
5. Cada dia DEVE ter exatamente 1 dieta (sempre "CREATE_0")
6. Varie os treinos ao longo da semana (não repita o mesmo treino em dias consecutivos)
7. Respeite o nível de condicionamento: iniciante (treinos mais leves), intermediário (treinos moderados), avançado (treinos intensos)
8. Para o objetivo "${user.goal}", ajuste intensidade e volume apropriadamente
9. Distribua grupos musculares de forma equilibrada (ex: segunda peitoral, terça costas, quarta pernas, etc)
10. Nos fins de semana, pode repetir treinos já criados ou fazer cardio/core`

    // Call AI API using fetch (same pattern as meals API)
    let aiResponse
    try {
      aiResponse = await fetch('https://apps.abacus.ai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.ABACUSAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o',
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userRequest }
          ],
          temperature: 0.7,
          max_tokens: 4000,
          response_format: { type: "json_object" }
        }),
      })

      if (!aiResponse.ok) {
        const errorText = await aiResponse.text()
        console.error('AI API Error Response:', errorText)
        throw new Error('Falha na requisição à API da IA')
      }
    } catch (apiError: any) {
      console.error('AI API Error:', apiError)
      throw new Error(`Erro de conexão com a IA. Por favor, tente novamente em alguns segundos.`)
    }

    const aiData = await aiResponse.json()
    const responseText = aiData.choices?.[0]?.message?.content?.trim() || '{}'
    
    let routineData
    try {
      const jsonText = responseText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim()
      routineData = JSON.parse(jsonText)
      
      // Validate required fields
      if (!routineData.name || !routineData.days) {
        throw new Error('Resposta da IA incompleta - faltam campos obrigatórios')
      }
      
      // Ensure all days exist
      for (const day of daysOfWeek) {
        if (!routineData.days[day]) {
          routineData.days[day] = { workoutIds: [], mealId: null }
        }
      }
    } catch (parseError) {
      console.error('Failed to parse AI response:', responseText)
      console.error('Parse error:', parseError)
      throw new Error('Falha ao processar resposta da IA. Por favor, tente novamente com uma descrição mais específica.')
    }

    // ETAPA 1: Criar treinos necessários COM EXERCÍCIOS
    const createdWorkouts: Record<string, string> = {}
    if (routineData.needsNewWorkouts && routineData.workoutsToCreate?.length > 0) {
      for (let i = 0; i < routineData.workoutsToCreate.length; i++) {
        const workoutToCreate = routineData.workoutsToCreate[i]
        
        // Gerar exercícios para este treino usando IA
        const exercisesPrompt = `Você é um personal trainer especializado. Crie exercícios específicos para este treino:

TREINO: ${workoutToCreate.name}
DESCRIÇÃO: ${workoutToCreate.description}
MÚSCULOS ALVO: ${workoutToCreate.targetMuscles}

PERFIL DO USUÁRIO:
- Objetivo: ${user.goal}
- Nível: ${user.fitnessLevel}

Retorne APENAS um JSON válido no seguinte formato:
{
  "exercises": [
    {
      "name": "Nome do Exercício",
      "description": "Descrição detalhada de como executar: posição inicial, movimento, postura correta, dicas (2-4 linhas)",
      "rounds": 3,
      "executionType": "reps",
      "executionValue": 12,
      "restTime": 60,
      "imageUrl": null
    }
  ]
}

REGRAS:
1. Crie 6-10 exercícios focados nos músculos alvo
2. Varie entre exercícios compostos e isolados
3. Use "executionType": "reps" para exercícios de força/hipertrofia e "time" para cardio/HIIT
4. "executionValue": repetições (se "reps") ou segundos (se "time")
5. "restTime": tempo de descanso em SEGUNDOS entre rounds
6. "description": OBRIGATÓRIO - instruções detalhadas de execução`

        let exercises = []
        try {
          const exercisesResponse = await fetch('https://apps.abacus.ai/v1/chat/completions', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${process.env.ABACUSAI_API_KEY}`,
            },
            body: JSON.stringify({
              model: 'gpt-4.1-mini',
              messages: [
                { role: 'system', content: 'You are a professional personal trainer. Always respond with valid JSON only.' },
                { role: 'user', content: exercisesPrompt }
              ],
              temperature: 0.7,
              response_format: { type: "json_object" }
            }),
          })

          if (exercisesResponse.ok) {
            const exercisesData = await exercisesResponse.json()
            const exercisesContent = exercisesData.choices[0].message.content
            const parsedExercises = JSON.parse(exercisesContent)
            exercises = parsedExercises.exercises || []
          }
        } catch (error) {
          console.error('Error generating exercises:', error)
        }

        // Criar treino no banco
        const newWorkout = await prisma.workout.create({
          data: {
            userId: session.user.id,
            name: workoutToCreate.name,
            description: workoutToCreate.description || '',
            exercises: JSON.stringify([]),
          },
        })

        // Criar exercícios no banco
        for (let j = 0; j < exercises.length; j++) {
          const exercise = exercises[j]
          await prisma.exercise.create({
            data: {
              workoutId: newWorkout.id,
              name: exercise.name,
              description: exercise.description || null,
              rounds: exercise.rounds || 1,
              executionType: exercise.executionType || 'reps',
              executionValue: exercise.executionValue || 12,
              restTime: exercise.restTime || 60,
              order: j,
              imageUrl: exercise.imageUrl || null,
            },
          })
        }

        createdWorkouts[`CREATE_${i}`] = newWorkout.id
      }
    }

    // ETAPA 2: Criar dietas necessárias COM ALIMENTOS
    const createdMeals: Record<string, string> = {}
    if (routineData.needsNewMeals && routineData.mealsToCreate?.length > 0) {
      for (let i = 0; i < routineData.mealsToCreate.length; i++) {
        const mealToCreate = routineData.mealsToCreate[i]
        const targetCalories = mealToCreate.targetCalories || dailyCalories

        // Gerar alimentos para esta dieta usando IA
        const foodsPrompt = `Você é um nutricionista especializado. Crie um plano alimentar completo para UM DIA:

DIETA: ${mealToCreate.planName}
CALORIAS ALVO: ${targetCalories} kcal
DESCRIÇÃO: ${mealToCreate.description}

PERFIL DO USUÁRIO:
- Objetivo: ${user.goal}
- Preferência: ${user.dietPreference}

Retorne APENAS um JSON válido no seguinte formato:
{
  "macros": {
    "calories": ${targetCalories},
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
          }
        ]
      }
    ],
    "lunch": [{"name": "Almoço", "foods": []}],
    "dinner": [{"name": "Jantar", "foods": []}],
    "snacks": [{"name": "Lanche", "foods": []}]
  }
}

REGRAS:
1. Crie UMA opção de cada refeição (breakfast, lunch, dinner, snacks)
2. Cada refeição deve ter 2-5 alimentos no array "foods"
3. Para CADA alimento forneça: name, quantity, unit, calories, protein, carbs, fats
4. Soma total de calorias deve ser próxima de ${targetCalories} kcal
5. Distribua: 25% café, 35% almoço, 30% jantar, 10% lanche
6. Respeite preferência: ${user.dietPreference}`

        let mealData: any = {
          macros: { calories: targetCalories, protein: 0, carbs: 0, fats: 0 },
          meals: { breakfast: [], lunch: [], dinner: [], snacks: [] }
        }

        try {
          const mealsResponse = await fetch('https://apps.abacus.ai/v1/chat/completions', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${process.env.ABACUSAI_API_KEY}`,
            },
            body: JSON.stringify({
              model: 'gpt-4.1-mini',
              messages: [
                { role: 'system', content: 'You are a professional nutritionist. Always respond with valid JSON only.' },
                { role: 'user', content: foodsPrompt }
              ],
              temperature: 0.7,
              response_format: { type: "json_object" }
            }),
          })

          if (mealsResponse.ok) {
            const mealsDataResponse = await mealsResponse.json()
            const mealsContent = mealsDataResponse.choices[0].message.content
            mealData = JSON.parse(mealsContent)
          }
        } catch (error) {
          console.error('Error generating meal foods:', error)
        }

        // Criar plano alimentar no banco
        const newMeal = await prisma.meal.create({
          data: {
            userId: session.user.id,
            planName: mealToCreate.planName,
            meals: JSON.stringify({ breakfast: [], lunch: [], dinner: [], snacks: [] }),
            macros: JSON.stringify(mealData.macros || { calories: targetCalories, protein: 0, carbs: 0, fats: 0 }),
          },
        })

        // Criar MealItems e Foods para cada categoria
        const categories = ['breakfast', 'lunch', 'dinner', 'snacks']
        
        for (const category of categories) {
          const mealsInCategory = mealData.meals?.[category] || []
          
          for (const meal of mealsInCategory) {
            if (!meal.foods || meal.foods.length === 0) continue
            
            // Criar MealItem
            const mealItem = await prisma.mealItem.create({
              data: {
                mealId: newMeal.id,
                name: meal.name || category,
              },
            })

            // Criar alimentos para este MealItem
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

        createdMeals[`CREATE_${i}`] = newMeal.id
      }
    }

    // ETAPA 3: Criar a rotina semanal
    const weeklyRoutine = await prisma.weeklyRoutine.create({
      data: {
        userId: session.user.id,
        name: routineData.name,
        description: routineData.description || '',
        schedule: JSON.stringify({}), // Manter compatibilidade
      },
    })

    // ETAPA 4: Criar os dias da rotina
    for (const dayKey of daysOfWeek) {
      const dayData = routineData.days[dayKey]
      if (!dayData) continue

      // Resolver IDs de treinos (usar criados ou existentes)
      const workoutIds = dayData.workoutIds?.map((id: string) => 
        createdWorkouts[id] || id
      ).filter(Boolean) || []

      // Resolver ID de dieta (usar criada ou existente)
      const mealId = dayData.mealId ? (createdMeals[dayData.mealId] || dayData.mealId) : null

      const routineDay = await prisma.weeklyRoutineDay.create({
        data: {
          routineId: weeklyRoutine.id,
          dayOfWeek: dayKey,
          mealId,
        },
      })

      // Criar assignments de treinos
      for (let i = 0; i < workoutIds.length; i++) {
        await prisma.workoutAssignment.create({
          data: {
            routineDayId: routineDay.id,
            workoutId: workoutIds[i],
            order: i,
          },
        })
      }
    }

    return NextResponse.json({
      id: weeklyRoutine.id,
      name: weeklyRoutine.name,
      description: weeklyRoutine.description,
      message: `Rotina criada com sucesso! ${routineData.needsNewWorkouts ? `Criados ${routineData.workoutsToCreate?.length || 0} novos treinos.` : ''} ${routineData.needsNewMeals ? `Criadas ${routineData.mealsToCreate?.length || 0} novas dietas.` : ''}`
    })
  } catch (error: any) {
    console.error('Error generating weekly routine:', error)
    console.error('Error stack:', error.stack)
    
    // Return more specific error message
    let errorMessage = 'Erro ao gerar rotina semanal.'
    
    if (error.message?.includes('conexão') || error.message?.includes('connection')) {
      errorMessage = 'Erro de conexão com a IA. Por favor, tente novamente em alguns segundos.'
    } else if (error.message?.includes('limit') || error.message?.includes('limite')) {
      errorMessage = error.message
    } else if (error.message?.includes('perfil')) {
      errorMessage = error.message
    } else if (error.message) {
      errorMessage = error.message
    }
    
    return NextResponse.json({ 
      error: errorMessage
    }, { status: 500 })
  }
}
