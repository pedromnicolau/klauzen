
/**
 * Script para remover o limite de IA do usuário Pedro Mira Nicolau
 * Atualiza o plano dele para ULTRA (tudo ilimitado)
 */

import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function upgradeUserPedro() {
  try {
    console.log('🔍 Procurando usuário Pedro Mira Nicolau (pedromiranicolau@gmail.com)...')
    
    // Buscar usuário pelo email específico
    const user = await prisma.user.findUnique({
      where: {
        email: 'pedromiranicolau@gmail.com'
      },
      include: {
        subscription: true,
        aiUsage: true,
      }
    })

    if (!user) {
      console.log('❌ Usuário pedromiranicolau@gmail.com não encontrado.')
      console.log('📋 Buscando todos os usuários cadastrados...')
      
      const allUsers = await prisma.user.findMany({
        select: { id: true, name: true, email: true }
      })
      
      console.log('\n👥 Usuários disponíveis:')
      allUsers.forEach(u => {
        console.log(`   - Nome: ${u.name || 'Sem nome'} | Email: ${u.email}`)
      })
      
      return
    }

    console.log(`✅ Usuário encontrado: ${user.name} (${user.email})`)
    console.log(`📊 Plano atual: ${user.subscription?.plan || 'BASIC'}`)
    
    // Verificar uso atual de IA
    if (user.aiUsage.length > 0) {
      console.log('\n📈 Uso de IA atual:')
      user.aiUsage.forEach(usage => {
        console.log(`   Mês ${usage.month}: ${usage.textCount} requisições de texto`)
      })
    }

    // Criar ou atualizar assinatura para ULTRA
    const subscription = await prisma.subscription.upsert({
      where: { userId: user.id },
      update: {
        plan: 'ULTRA',
        status: 'ACTIVE',
        currentPeriodStart: new Date(),
        currentPeriodEnd: new Date(new Date().setFullYear(new Date().getFullYear() + 10)), // 10 anos
        cancelAtPeriodEnd: false,
      },
      create: {
        userId: user.id,
        plan: 'ULTRA',
        status: 'ACTIVE',
        currentPeriodStart: new Date(),
        currentPeriodEnd: new Date(new Date().setFullYear(new Date().getFullYear() + 10)),
        cancelAtPeriodEnd: false,
      }
    })

    console.log(`\n🎉 Sucesso! Usuário ${user.name} atualizado para o plano ULTRA`)
    console.log('✨ Limites removidos - TUDO ILIMITADO:')
    console.log('   - IA de texto: ILIMITADA ♾️')
    console.log('   - Tokens: 500.000/mês')
    console.log('   - Imagens: ILIMITADAS ♾️')
    console.log('   - Rotinas: ILIMITADAS ♾️')
    console.log('   - Treinos: ILIMITADOS ♾️')
    console.log('   - Dietas: ILIMITADAS ♾️')
    console.log(`   - Período válido até: ${subscription.currentPeriodEnd?.toLocaleDateString('pt-BR')}`)

  } catch (error) {
    console.error('❌ Erro ao atualizar usuário:', error)
  } finally {
    await prisma.$disconnect()
  }
}

upgradeUserPedro()
