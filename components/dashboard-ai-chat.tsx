
'use client'

import { useState, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import { MessageSquare, Send, Loader2, Sparkles } from 'lucide-react'
import { useToast } from '@/hooks/use-toast'

export default function DashboardAIChat() {
  const { toast } = useToast()
  const [isOpen, setIsOpen] = useState(false)
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  // Scroll to textarea when it receives focus (prevents keyboard from covering it on mobile)
  const handleTextareaFocus = () => {
    setTimeout(() => {
      textareaRef.current?.scrollIntoView({ 
        behavior: 'smooth', 
        block: 'center' 
      })
    }, 300) // Small delay to allow keyboard to appear first
  }

  const handleAsk = async () => {
    if (!question.trim()) {
      toast({
        title: "Pergunta vazia",
        description: "Por favor, digite uma pergunta",
        variant: "destructive",
      })
      return
    }

    setIsLoading(true)
    setAnswer('')

    try {
      const res = await fetch('/api/ai-assistant/dashboard-chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ question }),
      })

      if (res.ok) {
        const data = await res.json()
        setAnswer(data.answer)
      } else {
        throw new Error('Failed to get answer')
      }
    } catch (error) {
      toast({
        title: "Erro",
        description: "Não foi possível obter resposta da IA",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <>
      <Card className="border-primary/50 bg-gradient-to-br from-primary/5 to-primary/10">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" />
            <CardTitle>Assistente IA</CardTitle>
          </div>
          <CardDescription>
            Faça perguntas sobre seus dados de treino e progresso
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={() => setIsOpen(true)} className="w-full">
            <MessageSquare className="mr-2 h-4 w-4" />
            Pedir para a IA
          </Button>
        </CardContent>
      </Card>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Assistente Inteligente</DialogTitle>
            <DialogDescription>
              Pergunte sobre seus treinos, dietas, progresso e estatísticas
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <Textarea
                ref={textareaRef}
                placeholder="Exemplo: Quantos treinos de força eu fiz semana passada? Ou: Qual foi minha evolução de peso no último mês?"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                onFocus={handleTextareaFocus}
                rows={4}
                className="resize-none"
              />
            </div>

            <Button 
              onClick={handleAsk} 
              disabled={isLoading || !question.trim()}
              className="w-full"
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Processando...
                </>
              ) : (
                <>
                  <Send className="mr-2 h-4 w-4" />
                  Enviar Pergunta
                </>
              )}
            </Button>

            {answer && (
              <Card className="bg-muted/50">
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-primary" />
                    Resposta da IA
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="prose prose-sm dark:prose-invert max-w-none whitespace-pre-wrap">
                    {answer}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
