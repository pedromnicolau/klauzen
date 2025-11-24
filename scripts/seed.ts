
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Iniciando seed do banco de dados...')

  // Create test admin user (required for testing)
  const adminPassword = await bcrypt.hash('johndoe123', 12)
  
  const adminUser = await prisma.user.upsert({
    where: { email: 'john@doe.com' },
    update: {},
    create: {
      email: 'john@doe.com',
      name: 'Administrador',
      password: adminPassword,
      age: 30,
      weight: 75.0,
      height: 175.0,
      goal: 'manutenção',
      fitnessLevel: 'intermediário',
      dietPreference: 'onívoro',
    },
  })

  console.log('✅ Usuário administrador criado:', { id: adminUser.id, email: adminUser.email })
  console.log('🎉 Seed concluído com sucesso!')
}

main()
  .catch((e) => {
    console.error('❌ Erro durante o seed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
