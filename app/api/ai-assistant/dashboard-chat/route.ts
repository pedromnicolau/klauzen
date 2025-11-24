
import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'

const ABACUS_API_KEY = process.env.ABACUSAI_API_KEY

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { question } = await request.json()

    if (!question) {
      return NextResponse.json({ error: 'Pergunta é obrigatória' }, { status: 400 })
    }

    // Buscar todos os dados do usuário
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      include: {
        workouts: {
          orderBy: { createdAt: 'desc' }
        },
        meals: {
          orderBy: { createdAt: 'desc' }
        },
        progress: {
          orderBy: { date: 'desc' }
        },
        weeklyRoutines: {
          orderBy: { createdAt: 'desc' }
        }
      }
    })

    if (!user) {
      return NextResponse.json({ error: 'Usuário não encontrado' }, { status: 404 })
    }

    // Processar dados dos treinos
    const workoutsData = user.workouts.map(w => {
      const exercises = typeof w.exercises === 'string' ? JSON.parse(w.exercises) : w.exercises
      return {
        id: w.id,
        name: w.name,
        description: w.description,
        exercisesCount: exercises.length,
        exercises: exercises,
        createdAt: w.createdAt.toISOString()
      }
    })

    // Processar dados das dietas
    const mealsData = user.meals.map(m => {
      const meals = typeof m.meals === 'string' ? JSON.parse(m.meals) : m.meals
      const macros = typeof m.macros === 'string' ? JSON.parse(m.macros) : m.macros
      return {
        id: m.id,
        planName: m.planName,
        meals: meals,
        macros: macros,
        createdAt: m.createdAt.toISOString()
      }
    })

    // Processar progresso
    const progressData = user.progress.map(p => {
      const measurements = p.measurements ? 
        (typeof p.measurements === 'string' ? JSON.parse(p.measurements) : p.measurements) : 
        null
      return {
        id: p.id,
        date: p.date.toISOString(),
        weight: p.weight,
        measurements: measurements,
        workoutCompleted: p.workoutCompleted,
        notes: p.notes
      }
    })

    // Processar rotinas semanais
    const routinesData = user.weeklyRoutines.map(r => {
      const schedule = typeof r.schedule === 'string' ? JSON.parse(r.schedule) : r.schedule
      return {
        id: r.id,
        name: r.name,
        description: r.description,
        schedule: schedule,
        createdAt: r.createdAt.toISOString()
      }
    })

    // Preparar contexto com os dados do usuário
    const userDataContext = `
Dados do Perfil:
- Nome: ${user.name || 'Não informado'}
- Email: ${user.email}
- Idade: ${user.age || 'Não informado'}
- Peso atual: ${user.weight ? user.weight + ' kg' : 'Não informado'}
- Altura: ${user.height ? user.height + ' cm' : 'Não informado'}
- Objetivo: ${user.goal || 'Não informado'}
- Nível de condicionamento: ${user.fitnessLevel || 'Não informado'}
- Preferência alimentar: ${user.dietPreference || 'Não informado'}

Treinos Criados (${workoutsData.length} no total):
${workoutsData.slice(0, 20).map(w => `
- ${w.name} (${w.exercisesCount} exercícios, criado em ${new Date(w.createdAt).toLocaleDateString('pt-BR')})
  Exercícios: ${w.exercises.map((e: any) => e.name).join(', ')}
`).join('\n')}

Planos Alimentares (${mealsData.length} no total):
${mealsData.slice(0, 10).map(m => `
- ${m.planName} (criado em ${new Date(m.createdAt).toLocaleDateString('pt-BR')})
  Calorias: ${m.macros?.calories || 'N/A'} kcal
  Proteínas: ${m.macros?.protein || 'N/A'}g
`).join('\n')}

Registros de Progresso (${progressData.length} no total):
${progressData.slice(0, 30).map(p => `
- Data: ${new Date(p.date).toLocaleDateString('pt-BR')}
  Peso: ${p.weight ? p.weight + ' kg' : 'Não registrado'}
  Treino completado: ${p.workoutCompleted ? 'Sim' : 'Não'}
  ${p.notes ? 'Notas: ' + p.notes : ''}
`).join('\n')}

Rotinas Semanais (${routinesData.length} no total):
${routinesData.slice(0, 5).map(r => `
- ${r.name} (criado em ${new Date(r.createdAt).toLocaleDateString('pt-BR')})
  ${r.description || ''}
`).join('\n')}
`

    const systemPrompt = `Você é um assistente inteligente de fitness especializado em análise de dados de treino e nutrição.

DADOS DO USUÁRIO:
${userDataContext}

Sua função é responder perguntas do usuário sobre seus dados de treino, progresso, dieta e rotinas.

Instruções importantes:
1. Analise os dados fornecidos cuidadosamente antes de responder
2. Seja preciso nos cálculos e estatísticas
3. Use datas em formato brasileiro (dd/mm/yyyy)
4. Forneça insights úteis quando relevante
5. Se não houver dados suficientes, seja honesto sobre isso
6. Responda em português brasileiro, de forma amigável e profissional
7. Para perguntas sobre períodos específicos (semana passada, último mês), considere os registros nas datas correspondentes
8. Calcule totais, médias e tendências quando solicitado

A data de hoje é: ${new Date().toLocaleDateString('pt-BR', { 
  weekday: 'long', 
  year: 'numeric', 
  month: 'long', 
  day: 'numeric' 
})}`

    const response = await fetch('https://apis.abacus.ai/chatllm/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${ABACUS_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: question }
        ],
        temperature: 0.3,
      }),
    })

    if (!response.ok) {
      throw new Error('Erro ao chamar API da IA')
    }

    const data = await response.json()
    const answer = data.choices[0].message.content

    return NextResponse.json({ answer })
  } catch (error) {
    console.error('Error in dashboard chat:', error)
    return NextResponse.json({ 
      error: 'Erro ao processar pergunta',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}
