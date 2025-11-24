
'use client'

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { ArrowLeft, Sparkles, Plus } from 'lucide-react'
import { ManualWorkoutForm } from '@/components/manual-workout-form'
import AIGeneratorChat from '@/components/ai-chat-generator'
import { Dumbbell } from 'lucide-react'

export default function CreateWorkoutPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const mode = searchParams.get('mode') || 'manual'
  const [isChatOpen, setIsChatOpen] = useState(mode === 'ai')
  const [isManualFormOpen, setIsManualFormOpen] = useState(mode === 'manual')

  useEffect(() => {
    if (mode === 'ai') {
      setIsChatOpen(true)
      setIsManualFormOpen(false)
    } else {
      setIsManualFormOpen(true)
      setIsChatOpen(false)
    }
  }, [mode])

  const handleSuccess = async () => {
    router.push('/workouts')
  }

  const handleBack = () => {
    router.back()
  }

  return (
    <div className="container mx-auto px-4 py-6 max-w-4xl">
      {/* Header com botão voltar */}
      <div className="flex items-center gap-4 mb-6">
        <Button
          variant="ghost"
          size="sm"
          onClick={handleBack}
          className="flex items-center gap-2"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar
        </Button>
        <div>
          <h1 className="text-2xl font-bold">
            {mode === 'ai' ? 'Gerar Treino com IA' : 'Criar Treino Manualmente'}
          </h1>
          <p className="text-sm text-muted-foreground">
            {mode === 'ai' 
              ? 'A IA irá criar um treino personalizado para você'
              : 'Crie seu treino adicionando exercícios personalizados'
            }
          </p>
        </div>
      </div>

      {/* Manual Workout Form - Fullscreen no mobile */}
      {mode === 'manual' && (
        <ManualWorkoutForm
          open={isManualFormOpen}
          onOpenChange={(open) => {
            setIsManualFormOpen(open)
            if (!open) handleBack()
          }}
          onSuccess={handleSuccess}
        />
      )}

      {/* AI Chat Generator - Fullscreen no mobile */}
      {mode === 'ai' && (
        <AIGeneratorChat
          isOpen={isChatOpen}
          onClose={() => {
            setIsChatOpen(false)
            handleBack()
          }}
          onSuccess={handleSuccess}
          title="Gerar Treino Personalizado"
          description="Descreva como é o treino que você gostaria. Por exemplo: 'Quero um treino de calistenia com foco em ganho de força para handstand push ups'"
          placeholder="Exemplo: Quero um treino HIIT de 30 minutos para queimar gordura..."
          icon={<Dumbbell className="w-5 h-5 text-primary" />}
        />
      )}
    </div>
  )
}
