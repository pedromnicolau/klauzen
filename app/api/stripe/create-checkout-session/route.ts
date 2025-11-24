
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { stripe } from '@/lib/stripe-config'
import { prisma } from '@/lib/db'
import { SubscriptionPlan } from '@prisma/client'

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    const { plan } = await request.json()

    if (!plan || (plan !== 'PRO' && plan !== 'ULTRA')) {
      return NextResponse.json(
        { error: 'Plano inválido' },
        { status: 400 }
      )
    }

    // Buscar ou criar usuário no banco
    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      include: { subscription: true },
    })

    if (!user) {
      return NextResponse.json(
        { error: 'Usuário não encontrado' },
        { status: 404 }
      )
    }

    // Verificar se já tem assinatura ativa
    if (
      user.subscription &&
      user.subscription.status === 'ACTIVE' &&
      user.subscription.stripeSubscriptionId
    ) {
      return NextResponse.json(
        { error: 'Você já possui uma assinatura ativa' },
        { status: 400 }
      )
    }

    // Obter price ID do plano
    const priceId =
      plan === 'PRO'
        ? process.env.STRIPE_PRO_PRICE_ID
        : process.env.STRIPE_ULTRA_PRICE_ID

    if (!priceId) {
      return NextResponse.json(
        { error: 'Plano não configurado. Configure as variáveis de ambiente do Stripe.' },
        { status: 500 }
      )
    }

    // Buscar ou criar Stripe Customer
    let stripeCustomerId = user.subscription?.stripeCustomerId

    if (!stripeCustomerId) {
      const customer = await stripe.customers.create({
        email: user.email,
        name: user.name || undefined,
        metadata: {
          userId: user.id,
        },
      })
      stripeCustomerId = customer.id
    }

    // Criar Checkout Session
    const origin = request.headers.get('origin') || 'http://localhost:3000'
    const checkoutSession = await stripe.checkout.sessions.create({
      customer: stripeCustomerId,
      mode: 'subscription',
      payment_method_types: ['card'],
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      success_url: `${origin}/settings?success=true`,
      cancel_url: `${origin}/settings?canceled=true`,
      metadata: {
        userId: user.id,
        plan,
      },
      subscription_data: {
        metadata: {
          userId: user.id,
          plan,
        },
      },
    })

    // Atualizar ou criar subscription no banco com stripeCustomerId
    await prisma.subscription.upsert({
      where: { userId: user.id },
      update: {
        stripeCustomerId,
      },
      create: {
        userId: user.id,
        plan: 'BASIC',
        status: 'INACTIVE',
        stripeCustomerId,
      },
    })

    return NextResponse.json({ sessionId: checkoutSession.id, url: checkoutSession.url })
  } catch (error: any) {
    console.error('Error creating checkout session:', error)
    return NextResponse.json(
      { error: error.message || 'Erro ao criar sessão de checkout' },
      { status: 500 }
    )
  }
}

