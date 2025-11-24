
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { CheckCircle2, Zap, Crown } from 'lucide-react'
import { toast } from 'sonner'

interface UpgradePaywallProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  message?: string
  suggestedPlan?: 'PRO' | 'ULTRA'
}

export function UpgradePaywall({
  open,
  onOpenChange,
  message = 'Você atingiu o limite do plano gratuito.',
  suggestedPlan = 'PRO',
}: UpgradePaywallProps) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)

  const handleUpgrade = async (plan: 'PRO' | 'ULTRA') => {
    setLoading(true)
    try {
      const response = await fetch('/api/stripe/create-checkout-session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ plan }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Erro ao criar sessão de checkout')
      }

      // Redirecionar para o Stripe Checkout
      if (data.url) {
        window.location.href = data.url
      }
    } catch (error: any) {
      console.error('Error upgrading:', error)
      toast.error(error.message || 'Erro ao processar upgrade')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl">Faça upgrade do seu plano</DialogTitle>
          <DialogDescription>{message}</DialogDescription>
        </DialogHeader>

        <div className="grid md:grid-cols-2 gap-6 mt-4">
          {/* Plano Pro */}
          <Card
            className={`${
              suggestedPlan === 'PRO'
                ? 'border-primary border-2'
                : 'border-border'
            }`}
          >
            <CardContent className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Zap className="h-6 w-6 text-primary" />
                  <h3 className="text-xl font-bold">Plano Pro</h3>
                </div>
                {suggestedPlan === 'PRO' && (
                  <span className="px-2 py-1 bg-primary text-primary-foreground text-xs rounded-full">
                    Recomendado
                  </span>
                )}
              </div>

              <div className="space-y-1">
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-bold">R$ 59,90</span>
                  <span className="text-muted-foreground">/mês</span>
                </div>
              </div>

              <ul className="space-y-2">
                <li className="flex items-center gap-2 text-sm">
                  <CheckCircle2 className="h-4 w-4 text-green-500 flex-shrink-0" />
                  <span>IA de texto ilimitada</span>
                </li>
                <li className="flex items-center gap-2 text-sm">
                  <CheckCircle2 className="h-4 w-4 text-green-500 flex-shrink-0" />
                  <span>30 imagens IA/mês</span>
                </li>
                <li className="flex items-center gap-2 text-sm">
                  <CheckCircle2 className="h-4 w-4 text-green-500 flex-shrink-0" />
                  <span>100.000 tokens/mês</span>
                </li>
                <li className="flex items-center gap-2 text-sm">
                  <CheckCircle2 className="h-4 w-4 text-green-500 flex-shrink-0" />
                  <span>Rotinas e treinos ilimitados</span>
                </li>
                <li className="flex items-center gap-2 text-sm">
                  <CheckCircle2 className="h-4 w-4 text-green-500 flex-shrink-0" />
                  <span>Suporte prioritário</span>
                </li>
              </ul>

              <Button
                className="w-full"
                onClick={() => handleUpgrade('PRO')}
                disabled={loading}
              >
                {loading ? 'Processando...' : 'Escolher Pro'}
              </Button>
            </CardContent>
          </Card>

          {/* Plano Ultra */}
          <Card
            className={`${
              suggestedPlan === 'ULTRA'
                ? 'border-primary border-2'
                : 'border-border'
            }`}
          >
            <CardContent className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Crown className="h-6 w-6 text-yellow-500" />
                  <h3 className="text-xl font-bold">Plano Ultra</h3>
                </div>
                {suggestedPlan === 'ULTRA' && (
                  <span className="px-2 py-1 bg-primary text-primary-foreground text-xs rounded-full">
                    Recomendado
                  </span>
                )}
              </div>

              <div className="space-y-1">
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-bold">R$ 99,90</span>
                  <span className="text-muted-foreground">/mês</span>
                </div>
              </div>

              <ul className="space-y-2">
                <li className="flex items-center gap-2 text-sm">
                  <CheckCircle2 className="h-4 w-4 text-green-500 flex-shrink-0" />
                  <span>IA de texto ilimitada</span>
                </li>
                <li className="flex items-center gap-2 text-sm">
                  <CheckCircle2 className="h-4 w-4 text-green-500 flex-shrink-0" />
                  <span>Imagens IA ilimitadas</span>
                </li>
                <li className="flex items-center gap-2 text-sm">
                  <CheckCircle2 className="h-4 w-4 text-green-500 flex-shrink-0" />
                  <span>500.000 tokens/mês</span>
                </li>
                <li className="flex items-center gap-2 text-sm">
                  <CheckCircle2 className="h-4 w-4 text-green-500 flex-shrink-0" />
                  <span>Tudo ilimitado</span>
                </li>
                <li className="flex items-center gap-2 text-sm">
                  <CheckCircle2 className="h-4 w-4 text-green-500 flex-shrink-0" />
                  <span>Acesso antecipado a features</span>
                </li>
                <li className="flex items-center gap-2 text-sm">
                  <CheckCircle2 className="h-4 w-4 text-green-500 flex-shrink-0" />
                  <span>Suporte premium 24/7</span>
                </li>
              </ul>

              <Button
                className="w-full"
                onClick={() => handleUpgrade('ULTRA')}
                disabled={loading}
              >
                {loading ? 'Processando...' : 'Escolher Ultra'}
              </Button>
            </CardContent>
          </Card>
        </div>
      </DialogContent>
    </Dialog>
  )
}

