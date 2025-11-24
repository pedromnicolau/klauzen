import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import DashboardClient from './dashboard-client'

const getDayOfWeek = () => {
  const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']
  return days[new Date().getDay()]
}

const getDayLabel = (dayKey: string) => {
  const labels: Record<string, string> = {
    sunday: 'Domingo',
    monday: 'Segunda-feira',
    tuesday: 'Terça-feira',
    wednesday: 'Quarta-feira',
    thursday: 'Quinta-feira',
    friday: 'Sexta-feira',
    saturday: 'Sábado',
  }
  return labels[dayKey] || dayKey
}

export default async function DashboardPage() {
  const session = await getServerSession(authOptions)
  
  // Buscar contagens
  const [user, workoutsCount, mealsCount, routinesCount] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session?.user?.id },
      select: {
        name: true,
        age: true,
        weight: true,
        height: true,
        goal: true,
        dailyWaterGoal: true,
      },
    }),
    prisma.workout.count({
      where: { userId: session?.user?.id },
    }),
    prisma.meal.count({
      where: { userId: session?.user?.id },
    }),
    prisma.weeklyRoutine.count({
      where: { userId: session?.user?.id },
    }),
  ])

  // Buscar rotina ativa
  const activeRoutine = await prisma.weeklyRoutine.findFirst({
    where: {
      userId: session?.user?.id,
      isActive: true,
    },
    include: {
      days: {
        include: {
          meal: {
            include: {
              mealItems: {
                orderBy: { order: 'asc' },
              },
            },
          },
          workouts: {
            include: {
              workout: true,
            },
            orderBy: { order: 'asc' },
          },
        },
      },
    },
  })

  const currentDay = getDayOfWeek()
  const todaySchedule = activeRoutine?.days?.find(d => d.dayOfWeek === currentDay)

  // Buscar registros do dia
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const tomorrow = new Date(today)
  tomorrow.setDate(tomorrow.getDate() + 1)

  const [waterIntakes, workoutCompletions, mealCompletions] = await Promise.all([
    prisma.waterIntake.findMany({
      where: {
        userId: session?.user?.id,
        date: {
          gte: today,
          lt: tomorrow,
        },
      },
    }),
    prisma.workoutCompletion.findMany({
      where: {
        userId: session?.user?.id,
        date: {
          gte: today,
          lt: tomorrow,
        },
      },
    }),
    prisma.mealCompletion.findMany({
      where: {
        userId: session?.user?.id,
        date: {
          gte: today,
          lt: tomorrow,
        },
      },
    }),
  ])

  const hasProfile = !!(user?.age && user?.weight && user?.height)
  const totalWaterToday = waterIntakes.reduce((sum, intake) => sum + intake.amount, 0)

  return (
    <DashboardClient
      user={user}
      hasProfile={hasProfile}
      workoutsCount={workoutsCount}
      mealsCount={mealsCount}
      routinesCount={routinesCount}
      activeRoutine={activeRoutine}
      todaySchedule={todaySchedule}
      currentDay={getDayLabel(currentDay)}
      totalWaterToday={totalWaterToday}
      workoutCompletions={workoutCompletions}
      mealCompletions={mealCompletions}
    />
  )
}
