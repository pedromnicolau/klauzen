/**
 * n8n Webhook Integration
 * 
 * Envia eventos do sistema Klauzen para workflows do n8n
 * Implementado como "fire and forget" para não afetar a performance
 */

export type N8nEventType = 
  | 'workout_generated'
  | 'meal_generated'
  | 'routine_generated'
  | 'workout_completed'
  | 'meal_completed'
  | 'user_registered'

export interface N8nWebhookData {
  event: N8nEventType
  timestamp: string
  user?: {
    id: string
    email: string
    age?: number
    weight?: number
    height?: number
    goal?: string
    fitnessLevel?: string
  }
  workout?: {
    id: string
    name: string
    description: string
    exerciseCount?: number
    totalDuration?: number
  }
  meal?: {
    id: string
    name: string
    description: string
    itemCount?: number
    totalCalories?: number
  }
  routine?: {
    id: string
    name: string
    description: string
  }
  request?: {
    userRequest: string
    conversationHistory?: string[]
  }
  metadata?: Record<string, any>
}

/**
 * Envia dados para webhook do n8n
 * Função assíncrona que não bloqueia a resposta ao usuário
 * 
 * @param data - Dados do evento a serem enviados
 * @returns void
 */
export async function sendToN8nWebhook(data: N8nWebhookData): Promise<void> {
  const webhookUrl = process.env.N8N_WEBHOOK_URL
  const webhookSecret = process.env.N8N_WEBHOOK_SECRET

  // Se não houver URL configurada, não faz nada
  if (!webhookUrl) {
    console.log('[n8n] Webhook URL not configured, skipping webhook')
    return
  }

  try {
    console.log('[n8n] Sending event to webhook:', data.event)
    
    // Prepara headers
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    }

    // Adiciona token de autenticação se configurado
    if (webhookSecret) {
      headers['X-Webhook-Secret'] = webhookSecret
    }

    // Prepara payload
    const payload = {
      ...data,
    }

    // Envia para o webhook (fire and forget)
    fetch(webhookUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    })
      .then(response => {
        if (response.ok) {
          console.log('[n8n] Event sent successfully:', data.event)
        } else {
          console.error('[n8n] Webhook response error:', response.status, response.statusText)
        }
      })
      .catch(error => {
        // Loga erro mas não propaga para não afetar o usuário
        console.error('[n8n] Error sending to webhook:', error.message)
      })

  } catch (error: any) {
    console.error('[n8n] Error preparing webhook:', error.message)
  }
}

/**
 * Helper para criar dados de evento de treino gerado
 */
export function createWorkoutGeneratedEvent(data: {
  userId: string
  userEmail: string
  userAge?: number
  userWeight?: number
  userHeight?: number
  userGoal?: string
  userFitnessLevel?: string
  workoutId: string
  workoutName: string
  workoutDescription: string
  exerciseCount: number
  userRequest?: string
  conversationHistory?: string[]
}): N8nWebhookData {
  return {
    event: 'workout_generated',
    timestamp: new Date().toISOString(),
    user: {
      id: data.userId,
      email: data.userEmail,
      age: data.userAge,
      weight: data.userWeight,
      height: data.userHeight,
      goal: data.userGoal,
      fitnessLevel: data.userFitnessLevel,
    },
    workout: {
      id: data.workoutId,
      name: data.workoutName,
      description: data.workoutDescription,
      exerciseCount: data.exerciseCount,
    },
    request: data.userRequest ? {
      userRequest: data.userRequest,
      conversationHistory: data.conversationHistory,
    } : undefined,
  }
}

/**
 * Helper para criar dados de evento de refeição gerada
 */
export function createMealGeneratedEvent(data: {
  userId: string
  userEmail: string
  mealId: string
  mealName: string
  mealDescription: string
  itemCount: number
  totalCalories?: number
  userRequest?: string
}): N8nWebhookData {
  return {
    event: 'meal_generated',
    timestamp: new Date().toISOString(),
    user: {
      id: data.userId,
      email: data.userEmail,
    },
    meal: {
      id: data.mealId,
      name: data.mealName,
      description: data.mealDescription,
      itemCount: data.itemCount,
      totalCalories: data.totalCalories,
    },
    request: data.userRequest ? {
      userRequest: data.userRequest,
    } : undefined,
  }
}

/**
 * Helper para criar dados de evento de rotina gerada
 */
export function createRoutineGeneratedEvent(data: {
  userId: string
  userEmail: string
  routineId: string
  routineName: string
  routineDescription: string
  userRequest?: string
}): N8nWebhookData {
  return {
    event: 'routine_generated',
    timestamp: new Date().toISOString(),
    user: {
      id: data.userId,
      email: data.userEmail,
    },
    routine: {
      id: data.routineId,
      name: data.routineName,
      description: data.routineDescription,
    },
    request: data.userRequest ? {
      userRequest: data.userRequest,
    } : undefined,
  }
}

/**
 * Helper para criar dados de evento de treino completado
 */
export function createWorkoutCompletedEvent(data: {
  userId: string
  userEmail: string
  workoutId: string
  workoutName: string
  workoutDescription: string
  duration?: number
  metadata?: Record<string, any>
}): N8nWebhookData {
  return {
    event: 'workout_completed',
    timestamp: new Date().toISOString(),
    user: {
      id: data.userId,
      email: data.userEmail,
    },
    workout: {
      id: data.workoutId,
      name: data.workoutName,
      description: data.workoutDescription,
      totalDuration: data.duration,
    },
    metadata: data.metadata,
  }
}

/**
 * Helper para criar dados de evento de novo usuário
 */
export function createUserRegisteredEvent(data: {
  userId: string
  userEmail: string
  userAge?: number
  userGoal?: string
}): N8nWebhookData {
  return {
    event: 'user_registered',
    timestamp: new Date().toISOString(),
    user: {
      id: data.userId,
      email: data.userEmail,
      age: data.userAge,
      goal: data.userGoal,
    },
  }
}
