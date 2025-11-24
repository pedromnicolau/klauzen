
import { SubscriptionPlan } from '@prisma/client'
import { SUBSCRIPTION_PLANS } from './stripe-config'

export function getPlanLimits(plan: SubscriptionPlan) {
  return SUBSCRIPTION_PLANS[plan].limits
}

export function checkLimitReached(
  currentUsage: number,
  limit: number
): boolean {
  if (limit === Infinity) return false
  return currentUsage >= limit
}

export interface UsageStats {
  textCount: number
  tokenCount: number
  imageCount: number
  routinesCount: number
  workoutsCount: number
  mealsCount: number
}

export interface PlanLimits {
  aiTextUsage: number
  tokenLimit: number
  imageLimit: number
  routines: number
  workouts: number
  meals: number
}

export function checkAllLimits(
  plan: SubscriptionPlan,
  usage: UsageStats
): {
  canUseTextAI: boolean
  canGenerateImage: boolean
  canCreateRoutine: boolean
  canCreateWorkout: boolean
  canCreateMeal: boolean
  tokensRemaining: number
  imagesRemaining: number
} {
  const limits = getPlanLimits(plan)

  return {
    canUseTextAI: !checkLimitReached(usage.textCount, limits.aiTextUsage),
    canGenerateImage: !checkLimitReached(usage.imageCount, limits.imageLimit),
    canCreateRoutine: !checkLimitReached(usage.routinesCount, limits.routines),
    canCreateWorkout: !checkLimitReached(usage.workoutsCount, limits.workouts),
    canCreateMeal: !checkLimitReached(usage.mealsCount, limits.meals),
    tokensRemaining: limits.tokenLimit === Infinity 
      ? Infinity 
      : Math.max(0, limits.tokenLimit - usage.tokenCount),
    imagesRemaining: limits.imageLimit === Infinity 
      ? Infinity 
      : Math.max(0, limits.imageLimit - usage.imageCount),
  }
}

