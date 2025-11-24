
import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import OpenAI from 'openai'

// Lazy initialization do OpenAI client
let openaiInstance: OpenAI | null = null

function getOpenAIClient() {
  if (!openaiInstance && process.env.ABACUSAI_API_KEY) {
    openaiInstance = new OpenAI({
      apiKey: process.env.ABACUSAI_API_KEY,
      baseURL: 'https://apis.abacus.ai/chatllm/v1',
    })
  }
  return openaiInstance
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { foodName, quantity, unit } = await req.json()

    if (!foodName || !quantity || !unit) {
      return NextResponse.json({ 
        error: 'foodName, quantity, and unit are required' 
      }, { status: 400 })
    }

    // Construir prompt para IA estimar valores nutricionais
    const unitText = unit === 'qtd' ? 'unidades' : unit
    const prompt = `Você é um nutricionista especializado. Estime os valores nutricionais para o seguinte alimento:

Alimento: ${foodName}
Quantidade: ${quantity} ${unitText}

Retorne APENAS um objeto JSON válido no seguinte formato, sem nenhum texto adicional:
{
  "calories": número (kcal totais),
  "protein": número (gramas de proteína),
  "carbs": número (gramas de carboidratos),
  "fats": número (gramas de gorduras)
}

IMPORTANTE:
- Valores devem ser números decimais
- Considere a quantidade especificada
- Se a unidade for "unidades", considere o tamanho médio do alimento
- Seja preciso e realista com base em tabelas nutricionais conhecidas`

    const openai = getOpenAIClient()
    if (!openai) {
      return NextResponse.json({ error: 'OpenAI client not configured' }, { status: 500 })
    }

    const completion = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [
        {
          role: 'system',
          content: 'Você é um assistente especializado em nutrição que sempre retorna JSON válido.'
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      temperature: 0.3,
      max_tokens: 300,
    })

    const responseText = completion.choices[0]?.message?.content?.trim() || '{}'
    
    // Tentar extrair JSON da resposta
    let nutritionData
    try {
      // Se a resposta vier com markdown, remove os backticks
      const jsonText = responseText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim()
      nutritionData = JSON.parse(jsonText)
    } catch (parseError) {
      console.error('Failed to parse AI response:', responseText)
      throw new Error('Falha ao processar resposta da IA')
    }

    // Validar se os campos existem e são números
    if (
      typeof nutritionData.calories !== 'number' ||
      typeof nutritionData.protein !== 'number' ||
      typeof nutritionData.carbs !== 'number' ||
      typeof nutritionData.fats !== 'number'
    ) {
      throw new Error('Resposta da IA em formato inválido')
    }

    return NextResponse.json({
      calories: Math.round(nutritionData.calories),
      protein: Math.round(nutritionData.protein * 10) / 10,
      carbs: Math.round(nutritionData.carbs * 10) / 10,
      fats: Math.round(nutritionData.fats * 10) / 10,
    })
  } catch (error) {
    console.error('Error estimating nutrition:', error)
    return NextResponse.json({ 
      error: 'Não foi possível estimar os valores nutricionais. Por favor, preencha manualmente.' 
    }, { status: 500 })
  }
}
