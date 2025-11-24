
import Stripe from 'stripe'

// Lazy initialization do Stripe client
let stripeInstance: Stripe | null = null

export function getStripeClient(): Stripe {
  if (!stripeInstance && process.env.STRIPE_SECRET_KEY) {
    stripeInstance = new Stripe(process.env.STRIPE_SECRET_KEY, {
      apiVersion: '2025-10-29.clover',
      typescript: true,
    })
  }
  
  if (!stripeInstance) {
    throw new Error('STRIPE_SECRET_KEY is not set in environment variables')
  }
  
  return stripeInstance
}

// Mantém export para compatibilidade - apenas para uso depois de verificar se está configurado
export const stripe = new Proxy({} as Stripe, {
  get(target, prop) {
    return getStripeClient()[prop as keyof Stripe]
  }
})

export const STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET || ''

// Planos de assinatura
export const SUBSCRIPTION_PLANS = {
  BASIC: {
    name: 'Basic',
    price: 0,
    priceId: null, // Grátis, sem Stripe Price ID
    features: [
      'Até 3 usos de IA por mês',
      '1 rotina de treino',
      '10 treinos personalizados',
      '7 dietas personalizadas',
    ],
    limits: {
      aiTextUsage: 3,
      tokenLimit: 0,
      imageLimit: 0,
      routines: 1,
      workouts: 10,
      meals: 7,
    },
  },
  PRO: {
    name: 'Pro',
    price: 59.90,
    priceId: process.env.STRIPE_PRO_PRICE_ID,
    features: [
      'IA de texto ilimitada',
      'IA de imagem (30 por mês)',
      '100.000 tokens/mês',
      'Rotinas e treinos ilimitados',
      'Dietas ilimitadas',
      'Suporte prioritário',
    ],
    limits: {
      aiTextUsage: Infinity,
      tokenLimit: 100000,
      imageLimit: 30,
      routines: Infinity,
      workouts: Infinity,
      meals: Infinity,
    },
  },
  ULTRA: {
    name: 'Ultra',
    price: 99.90,
    priceId: process.env.STRIPE_ULTRA_PRICE_ID,
    features: [
      'IA de texto ilimitada',
      'IA de imagem ilimitada',
      '500.000 tokens/mês',
      'Tudo ilimitado',
      'Acesso antecipado a novas features',
      'Suporte premium 24/7',
    ],
    limits: {
      aiTextUsage: Infinity,
      tokenLimit: 500000,
      imageLimit: Infinity,
      routines: Infinity,
      workouts: Infinity,
      meals: Infinity,
    },
  },
} as const

export type SubscriptionPlanType = keyof typeof SUBSCRIPTION_PLANS

