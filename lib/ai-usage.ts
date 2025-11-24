import { prisma } from '@/lib/db'
import { SubscriptionPlan } from '@prisma/client'
import { getPlanLimits } from './subscription-limits'

/**
 * Verifica e incrementa o uso de IA de texto do usuário para o mês atual
 * @param userId - ID do usuário
 * @param tokensUsed - Número de tokens usados nesta requisição
 * @returns Objeto com sucesso e informações de limite
 */
export async function checkAndIncrementTextAiUsage(
  userId: string,
  tokensUsed: number = 0
): Promise<{ success: boolean; message?: string; remaining?: number }> {
  // Buscar plano do usuário
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { subscription: true },
  })

  if (!user) {
    return { success: false, message: 'Usuário não encontrado' }
  }

  // Força plano PRO para uso ilimitado de IA
  const plan = 'PRO'
  const limits = getPlanLimits(plan)

  const now = new Date()
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`

  // Buscar ou criar registro de uso para o mês atual
  const aiUsage = await prisma.aiUsage.upsert({
    where: {
      userId_month: {
        userId,
        month: currentMonth,
      },
    },
    update: {},
    create: {
      userId,
      month: currentMonth,
      count: 0,
      textCount: 0,
      tokenCount: 0,
      imageCount: 0,
    },
  })

  // Verificar limite de requisições de texto
  if (aiUsage.textCount >= limits.aiTextUsage) {
    return {
      success: false,
      message: `Você atingiu o limite de ${limits.aiTextUsage} usos de IA para o plano ${plan}. Faça upgrade para continuar!`,
      remaining: 0,
    }
  }

  // Verificar limite de tokens (se aplicável)
  if (limits.tokenLimit !== Infinity && aiUsage.tokenCount + tokensUsed > limits.tokenLimit) {
    return {
      success: false,
      message: `Você atingiu o limite de tokens para o plano ${plan}. Faça upgrade para continuar!`,
      remaining: 0,
    }
  }

  // Incrementar os contadores
  await prisma.aiUsage.update({
    where: { id: aiUsage.id },
    data: {
      textCount: { increment: 1 },
      tokenCount: { increment: tokensUsed },
      count: { increment: 1 }, // Legacy support
    },
  })

  const newTextCount = aiUsage.textCount + 1
  const remaining =
    limits.aiTextUsage === Infinity
      ? Infinity
      : limits.aiTextUsage - newTextCount

  return {
    success: true,
    remaining,
  }
}

/**
 * Legacy function for backwards compatibility
 * Calls checkAndIncrementTextAiUsage internally
 */
export async function checkAndIncrementAiUsage(userId: string): Promise<{
  allowed: boolean
  currentUsage: number
  limit: number
  remainingUsage: number
}> {
  const result = await checkAndIncrementTextAiUsage(userId, 0)

  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { subscription: true },
  })

  // Força plano PRO para uso ilimitado de IA
  const plan = 'PRO'
  const limits = getPlanLimits(plan)

  const now = new Date()
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`

  const aiUsage = await prisma.aiUsage.findUnique({
    where: {
      userId_month: {
        userId,
        month: currentMonth,
      },
    },
  })

  const currentUsage = aiUsage?.textCount || 0

  return {
    allowed: result.success,
    currentUsage,
    limit: limits.aiTextUsage === Infinity ? 999999 : limits.aiTextUsage,
    remainingUsage: result.remaining || 0,
  }
}

/**
 * Incrementa o uso de geração de imagens
 */
export async function incrementImageUsage(
  userId: string
): Promise<{ success: boolean; message?: string }> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { subscription: true },
  })

  if (!user) {
    return { success: false, message: 'Usuário não encontrado' }
  }

  // Força plano PRO para uso ilimitado de IA
  const plan = 'PRO'
  const limits = getPlanLimits(plan)

  if (limits.imageLimit === 0) {
    return {
      success: false,
      message: 'Geração de imagens não disponível no plano BASIC. Faça upgrade!',
    }
  }

  const now = new Date()
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`

  const aiUsage = await prisma.aiUsage.upsert({
    where: {
      userId_month: {
        userId,
        month: currentMonth,
      },
    },
    update: {},
    create: {
      userId,
      month: currentMonth,
      count: 0,
      textCount: 0,
      tokenCount: 0,
      imageCount: 0,
    },
  })

  if (aiUsage.imageCount >= limits.imageLimit) {
    return {
      success: false,
      message: `Limite de ${limits.imageLimit} imagens atingido. Faça upgrade para o plano ULTRA!`,
    }
  }

  await prisma.aiUsage.update({
    where: { id: aiUsage.id },
    data: {
      imageCount: { increment: 1 },
    },
  })

  return { success: true }
}

/**
 * Obtém estatísticas de uso de IA do usuário
 */
export async function getAiUsageStats(userId: string): Promise<{
  plan: string
  currentUsage: number
  limit: number
  remainingUsage: number
  resetDate: string
  textCount: number
  textLimit: number
  textRemaining: number
  tokenCount: number
  tokenLimit: number
  tokenRemaining: number
  imageCount: number
  imageLimit: number
  imageRemaining: number
  canUseTextAI: boolean
  canGenerateImage: boolean
}> {
  const now = new Date()
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`

  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { subscription: true },
  })

  if (!user) {
    throw new Error('Usuário não encontrado')
  }

  // Força plano PRO para uso ilimitado de IA
  const plan = 'PRO'
  const limits = getPlanLimits(plan)

  const aiUsage = await prisma.aiUsage.findUnique({
    where: {
      userId_month: {
        userId,
        month: currentMonth,
      },
    },
  })

  const textCount = aiUsage?.textCount || 0
  const tokenCount = aiUsage?.tokenCount || 0
  const imageCount = aiUsage?.imageCount || 0

  const textRemaining =
    limits.aiTextUsage === Infinity
      ? 999999
      : Math.max(0, limits.aiTextUsage - textCount)

  const tokenRemaining =
    limits.tokenLimit === Infinity
      ? 999999
      : Math.max(0, limits.tokenLimit - tokenCount)

  const imageRemaining =
    limits.imageLimit === Infinity
      ? 999999
      : Math.max(0, limits.imageLimit - imageCount)

  // Calculate reset date (first day of next month)
  const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1)
  const resetDate = nextMonth.toLocaleDateString('pt-BR')

  return {
    plan,
    currentUsage: textCount,
    limit: limits.aiTextUsage === Infinity ? 999999 : limits.aiTextUsage,
    remainingUsage: textRemaining,
    resetDate,
    textCount,
    textLimit: limits.aiTextUsage === Infinity ? 999999 : limits.aiTextUsage,
    textRemaining,
    tokenCount,
    tokenLimit: limits.tokenLimit === Infinity ? 999999 : limits.tokenLimit,
    tokenRemaining,
    imageCount,
    imageLimit: limits.imageLimit === Infinity ? 999999 : limits.imageLimit,
    imageRemaining,
    canUseTextAI: textRemaining > 0,
    canGenerateImage: imageRemaining > 0,
  }
}
