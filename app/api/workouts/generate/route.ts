import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { checkAndIncrementAiUsage } from '@/lib/ai-usage'
import { sendToN8nWebhook } from '@/lib/n8n-webhook'

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get user profile
    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
    })

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    if (!user?.age || !user?.weight || !user?.height) {
      return NextResponse.json({ 
        error: 'Complete seu perfil antes de gerar treinos' 
      }, { status: 400 })
    }

    // Check AI usage limit
    const aiUsageCheck = await checkAndIncrementAiUsage(user.id)
    
    if (!aiUsageCheck.allowed) {
      return NextResponse.json({ 
        error: `Você atingiu o limite de ${aiUsageCheck.limit} gerações de IA por mês. Seu limite será resetado no próximo mês. Uso atual: ${aiUsageCheck.currentUsage}/${aiUsageCheck.limit}` 
      }, { status: 429 })
    }

    // Get custom request from user
    const body = await request.json()
    const userRequest = body.userRequest || ''
    const conversationHistory = body.conversationHistory || []

    // Check if the request is EXTREMELY vague (single character, random word, etc.)
    // Only ask for more info in extreme cases
    const isExtremelyVague = !userRequest || 
                             userRequest.trim().length < 3 || 
                             /^[^a-zA-Z0-9áéíóúâêôãõçÁÉÍÓÚÂÊÔÃÕÇ\s]+$/.test(userRequest.trim())

    if (isExtremelyVague && !body.confirmed) {
      return NextResponse.json({
        needsMoreInfo: true,
        questions: [
          "Que tipo de treino você gostaria? (Ex: HIIT, força, cardio, yoga, etc.)",
          "Qual é o foco do seu treino? (Ex: perda de peso, ganho de massa, mobilidade, resistência)",
          "Quanto tempo você tem disponível para treinar?"
        ],
        message: "Por favor, forneça mais detalhes sobre o treino que você deseja criar:",
      })
    }


    // Enviar pedido para o n8n e aguardar resposta
    const webhookUrl = process.env.N8N_WEBHOOK_URL
    if (!webhookUrl) {
      throw new Error('N8N webhook URL is not configured')
    }
    const n8nResponse = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        user: {
          id: user.id,
          email: user.email,
          age: user.age,
          weight: user.weight,
          height: user.height,
          goal: user.goal,
          fitnessLevel: user.fitnessLevel,
        },
        request: {
          userRequest,
          conversationHistory,
        }
      }),
    })

    if (!n8nResponse.ok) {
      throw new Error('Erro ao gerar treino via n8n')
    }

    const generatedWorkout = await n8nResponse.json()

    // Garantir que name e description nunca sejam undefined ou vazios
    let safeName = ''
    if (typeof generatedWorkout.name === 'string' && generatedWorkout.name.trim()) {
      safeName = generatedWorkout.name.trim()
    } else {
      safeName = 'Treino sem nome'
    }
    let safeDescription = ''
    if (typeof generatedWorkout.description === 'string' && generatedWorkout.description.trim()) {
      safeDescription = generatedWorkout.description.trim()
    }

    // Salvar treino no banco normalmente
    const workout = await prisma.workout.create({
      data: {
        userId: user.id,
        name: safeName,
        description: safeDescription,
        exercises: JSON.stringify([]),
      },
    })

    for (let i = 0; i < (generatedWorkout.exercises?.length || 0); i++) {
      const exercise = generatedWorkout.exercises[i]
      await prisma.exercise.create({
        data: {
          workoutId: workout.id,
          name: exercise.name,
          description: exercise.description || null,
          rounds: exercise.rounds || 1,
          executionType: exercise.executionType || 'time',
          executionValue: exercise.executionValue || 30,
          restTime: exercise.restTime || 0,
          order: i,
          imageUrl: exercise.imageUrl || null,
        },
      })
    }

    return NextResponse.json({
      ...workout,
      exercises: generatedWorkout.exercises,
    })
  } catch (error: any) {
    console.error('Error generating workout:', error)
    return NextResponse.json({ 
      error: error.message || 'Internal server error' 
    }, { status: 500 })
  }
}
