'use client'

import { useState, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import { useToast } from '@/hooks/use-toast'
import { Loader2, Send, Sparkles, CheckCircle } from 'lucide-react'

type Message = {
  role: 'user' | 'assistant'
  content: string
  questions?: string[]
}

type AIGeneratorChatProps = {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => Promise<void>  // Renamed from onGenerate - only refreshes data, doesn't generate
  title: string
  description: string
  placeholder: string
  icon?: React.ReactNode
  apiEndpoint?: string  // API endpoint to call (defaults to /api/workouts/generate)
  successMessage?: string  // Custom success message
}

export default function AIGeneratorChat({
  isOpen,
  onClose,
  onSuccess,
  title,
  description,
  placeholder,
  icon,
  apiEndpoint = '/api/workouts/generate',
  successMessage = '✅ Perfeito! Seu plano foi gerado com sucesso! Você pode fechar esse diálogo e visualizar seu novo plano.'
}: AIGeneratorChatProps) {
  const { toast } = useToast()
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: description
    }
  ])
  const [userInput, setUserInput] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)
  const [conversationHistory, setConversationHistory] = useState<string[]>([])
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

  const handleSubmit = async (e: React.FormEvent, forceGenerate = false) => {
    e.preventDefault()
    if (!userInput.trim() || isGenerating) return

    const newMessage: Message = {
      role: 'user',
      content: userInput
    }

    setMessages(prev => [...prev, newMessage])
    const currentInput = userInput
    const updatedHistory = [...conversationHistory, currentInput]
    setConversationHistory(updatedHistory)
    setUserInput('')
    setIsGenerating(true)

    try {
      // Make API call to check if more info is needed
      const res = await fetch(apiEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userRequest: updatedHistory.join(' '),
          conversationHistory: updatedHistory,
          confirmed: forceGenerate,
        }),
      })

      const data = await res.json()

      if (data.needsMoreInfo && !forceGenerate) {
        // AI needs more information
        setMessages(prev => [...prev, {
          role: 'assistant',
          content: data.message || 'Preciso de mais informações para criar o plano perfeito:',
          questions: data.questions || []
        }])
      } else if (res.ok) {
        // Plan created successfully - just refresh the list
        await onSuccess()
        
        setMessages(prev => [...prev, {
          role: 'assistant',
          content: successMessage
        }])
        
        // Auto-close after 2 seconds
        setTimeout(() => {
          onClose()
          setMessages([{
            role: 'assistant',
            content: description
          }])
          setConversationHistory([])
        }, 2000)
      } else {
        throw new Error(data.error || 'Erro ao gerar plano')
      }
    } catch (error: any) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: `❌ Desculpe, ocorreu um erro: ${error.message}. Por favor, tente novamente com uma descrição diferente.`
      }])
    } finally {
      setIsGenerating(false)
    }
  }

  const handleGenerateAnyway = async () => {
    if (conversationHistory.length === 0) return
    
    setIsGenerating(true)
    setMessages(prev => [...prev, {
      role: 'user',
      content: 'Criar plano com as informações fornecidas'
    }])

    try {
      const res = await fetch(apiEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userRequest: conversationHistory.join(' '),
          conversationHistory,
          confirmed: true,
        }),
      })

      const data = await res.json()

      if (res.ok) {
        // Plan created successfully - just refresh the list
        await onSuccess()
        
        setMessages(prev => [...prev, {
          role: 'assistant',
          content: successMessage
        }])
        
        setTimeout(() => {
          onClose()
          setMessages([{
            role: 'assistant',
            content: description
          }])
          setConversationHistory([])
        }, 2000)
      } else {
        throw new Error(data.error || 'Erro ao gerar plano')
      }
    } catch (error: any) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: `❌ Desculpe, ocorreu um erro: ${error.message}. Por favor, tente novamente.`
      }])
    } finally {
      setIsGenerating(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => {
      if (!open && !isGenerating) {
        onClose()
        setMessages([{
          role: 'assistant',
          content: description
        }])
        setUserInput('')
        setConversationHistory([])
      }
    }}>
      <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-2xl max-h-[85vh] flex flex-col overflow-hidden">
        <DialogHeader>
          <div className="flex items-center gap-2">
            {icon}
            <DialogTitle>{title}</DialogTitle>
          </div>
        </DialogHeader>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto space-y-4 py-4 min-h-[300px]">
          {messages.map((message, index) => (
            <div key={index}>
              <div
                className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <Card className={`max-w-[85%] ${
                  message.role === 'user' 
                    ? 'bg-primary text-primary-foreground' 
                    : 'bg-muted'
                }`}>
                  <CardContent className="p-3">
                    <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                  </CardContent>
                </Card>
              </div>
              
              {/* Questions from AI */}
              {message.questions && message.questions.length > 0 && (
                <div className="mt-3 ml-4 space-y-2">
                  {message.questions.map((question, qIndex) => (
                    <div key={qIndex} className="flex items-start gap-2 text-sm text-muted-foreground">
                      <span className="font-medium">{qIndex + 1}.</span>
                      <span>{question}</span>
                    </div>
                  ))}
                  <div className="mt-3">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={handleGenerateAnyway}
                      disabled={isGenerating}
                    >
                      <CheckCircle className="w-4 h-4 mr-2" />
                      Criar mesmo assim
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ))}
          
          {isGenerating && (
            <div className="flex justify-start">
              <Card className="bg-muted">
                <CardContent className="p-3 flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <p className="text-sm">Analisando sua solicitação...</p>
                </CardContent>
              </Card>
            </div>
          )}
        </div>

        {/* Input */}
        <form onSubmit={handleSubmit} className="flex gap-2 pt-4 border-t">
          <Textarea
            ref={textareaRef}
            value={userInput}
            onChange={(e) => setUserInput(e.target.value)}
            onFocus={handleTextareaFocus}
            placeholder={placeholder}
            className="min-h-[80px] resize-none"
            disabled={isGenerating}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                handleSubmit(e)
              }
            }}
          />
          <Button 
            type="submit" 
            size="icon" 
            className="h-[80px] w-12 shrink-0"
            disabled={!userInput.trim() || isGenerating}
          >
            {isGenerating ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
