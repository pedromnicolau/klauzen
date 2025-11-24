
import { NextRequest, NextResponse } from 'next/server'
import { stripe, STRIPE_WEBHOOK_SECRET } from '@/lib/stripe-config'
import { prisma } from '@/lib/db'
import { SubscriptionPlan, SubscriptionStatus } from '@prisma/client'
import Stripe from 'stripe'

export async function POST(request: NextRequest) {
  const body = await request.text()
  const signature = request.headers.get('stripe-signature')

  if (!signature) {
    return NextResponse.json(
      { error: 'Missing stripe-signature header' },
      { status: 400 }
    )
  }

  let event: Stripe.Event

  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      STRIPE_WEBHOOK_SECRET
    )
  } catch (error: any) {
    console.error('⚠️  Webhook signature verification failed:', error.message)
    return NextResponse.json(
      { error: 'Webhook signature verification failed' },
      { status: 400 }
    )
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session
        await handleCheckoutComplete(session)
        break
      }

      case 'customer.subscription.created':
      case 'customer.subscription.updated': {
        const subscription = event.data.object as Stripe.Subscription
        await handleSubscriptionUpdate(subscription)
        break
      }

      case 'customer.subscription.deleted': {
        const subscription = event.data.object as Stripe.Subscription
        await handleSubscriptionDeleted(subscription)
        break
      }

      case 'invoice.payment_failed': {
        const invoice = event.data.object as Stripe.Invoice
        await handlePaymentFailed(invoice)
        break
      }

      case 'invoice.payment_succeeded': {
        const invoice = event.data.object as Stripe.Invoice
        await handlePaymentSucceeded(invoice)
        break
      }

      default:
        console.log(`Unhandled event type: ${event.type}`)
    }

    return NextResponse.json({ received: true })
  } catch (error: any) {
    console.error('Error processing webhook:', error)
    return NextResponse.json(
      { error: 'Webhook handler failed' },
      { status: 500 }
    )
  }
}

async function handleCheckoutComplete(session: Stripe.Checkout.Session) {
  const userId = session.metadata?.userId
  const plan = session.metadata?.plan as SubscriptionPlan

  if (!userId || !plan) {
    console.error('Missing userId or plan in checkout session metadata')
    return
  }

  // Atualizar subscription com o ID da assinatura do Stripe
  await prisma.subscription.update({
    where: { userId },
    data: {
      stripeSubscriptionId: session.subscription as string,
      plan,
      status: 'ACTIVE',
    },
  })

  console.log(`✅ Checkout completed for user ${userId}, plan: ${plan}`)
}

async function handleSubscriptionUpdate(subscription: Stripe.Subscription) {
  const userId = subscription.metadata?.userId
  const plan = subscription.metadata?.plan as SubscriptionPlan

  if (!userId) {
    console.error('Missing userId in subscription metadata')
    return
  }

  const status = mapStripeStatusToPrisma(subscription.status)
  const priceId = subscription.items.data[0]?.price.id

  const currentPeriodStart = (subscription as any).current_period_start
  const currentPeriodEnd = (subscription as any).current_period_end
  const cancelAtPeriodEnd = (subscription as any).cancel_at_period_end

  await prisma.subscription.update({
    where: { userId },
    data: {
      plan: plan || undefined,
      status,
      stripePriceId: priceId,
      stripeSubscriptionId: subscription.id,
      currentPeriodStart: currentPeriodStart ? new Date(currentPeriodStart * 1000) : undefined,
      currentPeriodEnd: currentPeriodEnd ? new Date(currentPeriodEnd * 1000) : undefined,
      cancelAtPeriodEnd: cancelAtPeriodEnd || false,
    },
  })

  console.log(`✅ Subscription updated for user ${userId}, status: ${status}`)
}

async function handleSubscriptionDeleted(subscription: Stripe.Subscription) {
  const userId = subscription.metadata?.userId

  if (!userId) {
    console.error('Missing userId in subscription metadata')
    return
  }

  // Reverter para plano BASIC quando assinatura é cancelada
  await prisma.subscription.update({
    where: { userId },
    data: {
      plan: 'BASIC',
      status: 'CANCELED',
      stripeSubscriptionId: null,
      stripePriceId: null,
      currentPeriodEnd: null,
      cancelAtPeriodEnd: false,
    },
  })

  console.log(`✅ Subscription deleted for user ${userId}, reverted to BASIC`)
}

async function handlePaymentFailed(invoice: Stripe.Invoice) {
  const subscriptionId = (invoice as any).subscription as string

  if (!subscriptionId) return

  const subscription = await stripe.subscriptions.retrieve(subscriptionId)
  const userId = subscription.metadata?.userId

  if (!userId) {
    console.error('Missing userId in subscription metadata')
    return
  }

  await prisma.subscription.update({
    where: { userId },
    data: {
      status: 'PAST_DUE',
    },
  })

  console.log(`⚠️  Payment failed for user ${userId}`)
}

async function handlePaymentSucceeded(invoice: Stripe.Invoice) {
  const subscriptionId = (invoice as any).subscription as string

  if (!subscriptionId) return

  const subscription = await stripe.subscriptions.retrieve(subscriptionId)
  const userId = subscription.metadata?.userId

  if (!userId) {
    console.error('Missing userId in subscription metadata')
    return
  }

  await prisma.subscription.update({
    where: { userId },
    data: {
      status: 'ACTIVE',
    },
  })

  console.log(`✅ Payment succeeded for user ${userId}`)
}

function mapStripeStatusToPrisma(
  stripeStatus: Stripe.Subscription.Status
): SubscriptionStatus {
  switch (stripeStatus) {
    case 'active':
      return 'ACTIVE'
    case 'past_due':
      return 'PAST_DUE'
    case 'canceled':
    case 'unpaid':
      return 'CANCELED'
    case 'incomplete':
    case 'incomplete_expired':
    case 'trialing':
    case 'paused':
    default:
      return 'INACTIVE'
  }
}

