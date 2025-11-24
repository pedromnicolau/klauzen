
'use client'

import { useState } from 'react'
import { signIn } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useToast } from '@/hooks/use-toast'
import { Lock, Mail, User, KeyRound } from 'lucide-react'
import { Separator } from '@/components/ui/separator'

export default function SignupPage() {
  const [step, setStep] = useState<'email' | 'complete'>('email')
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    verificationCode: '',
  })
  const [isLoading, setIsLoading] = useState(false)
  const [isSendingCode, setIsSendingCode] = useState(false)
  const [isGoogleLoading, setIsGoogleLoading] = useState(false)
  const [codeSent, setCodeSent] = useState(false)
  const router = useRouter()
  const { toast } = useToast()

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
  }

  const handleGoogleSignIn = async () => {
    setIsGoogleLoading(true)
    try {
      await signIn('google', { callbackUrl: '/dashboard' })
    } catch (error) {
      toast({
        title: "Erro",
        description: "Ocorreu um erro ao fazer login com Google",
        variant: "destructive",
      })
      setIsGoogleLoading(false)
    }
  }

  const handleSendCode = async (e: React.FormEvent) => {
    e.preventDefault()
    
    const { email } = formData

    if (!email) {
      toast({
        title: "Erro",
        description: "Por favor, insira seu email",
        variant: "destructive",
      })
      return
    }

    setIsSendingCode(true)

    try {
      const response = await fetch('/api/auth/send-verification-code', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          type: 'signup',
        }),
      })

      const data = await response.json()

      if (response.ok) {
        toast({
          title: "Código enviado!",
          description: "Verifique seu email para obter o código de verificação",
        })
        setCodeSent(true)
        setStep('complete')
      } else {
        toast({
          title: "Erro",
          description: data.error || "Erro ao enviar código",
          variant: "destructive",
        })
      }
    } catch (error) {
      toast({
        title: "Erro",
        description: "Ocorreu um erro inesperado. Tente novamente.",
        variant: "destructive",
      })
    } finally {
      setIsSendingCode(false)
    }
  }

  const handleResendCode = async () => {
    setIsSendingCode(true)
    
    try {
      const response = await fetch('/api/auth/send-verification-code', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: formData.email,
          type: 'signup',
        }),
      })

      const data = await response.json()

      if (response.ok) {
        toast({
          title: "Código reenviado!",
          description: "Um novo código foi enviado para seu email",
        })
      } else {
        toast({
          title: "Erro",
          description: data.error || "Erro ao reenviar código",
          variant: "destructive",
        })
      }
    } catch (error) {
      toast({
        title: "Erro",
        description: "Ocorreu um erro inesperado. Tente novamente.",
        variant: "destructive",
      })
    } finally {
      setIsSendingCode(false)
    }
  }

  const handleCompleteSignup = async (e: React.FormEvent) => {
    e.preventDefault()
    
    const { name, email, password, confirmPassword, verificationCode } = formData

    if (!name || !password || !confirmPassword || !verificationCode) {
      toast({
        title: "Erro",
        description: "Por favor, preencha todos os campos",
        variant: "destructive",
      })
      return
    }

    if (password !== confirmPassword) {
      toast({
        title: "Erro",
        description: "As senhas não coincidem",
        variant: "destructive",
      })
      return
    }

    if (password.length < 6) {
      toast({
        title: "Erro",
        description: "A senha deve ter pelo menos 6 caracteres",
        variant: "destructive",
      })
      return
    }

    setIsLoading(true)

    try {
      const response = await fetch('/api/signup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name,
          email,
          password,
          verificationCode,
        }),
      })

      const data = await response.json()

      if (response.ok) {
        toast({
          title: "Conta criada!",
          description: "Entrando em sua conta...",
        })
        
        // Login automático após criar a conta
        const result = await signIn('credentials', {
          email,
          password,
          redirect: false,
        })

        if (result?.error) {
          toast({
            title: "Erro",
            description: "Conta criada, mas houve um erro ao fazer login. Por favor, faça login manualmente.",
            variant: "destructive",
          })
          router.replace('/auth/login')
        } else {
          toast({
            title: "Bem-vindo ao Klauzen.IA! 🎉",
            description: "Sua conta foi criada com sucesso",
          })
          router.replace('/dashboard')
        }
      } else {
        toast({
          title: "Erro",
          description: data.error || "Ocorreu um erro ao criar a conta",
          variant: "destructive",
        })
      }
    } catch (error) {
      toast({
        title: "Erro",
        description: "Ocorreu um erro inesperado. Tente novamente.",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Card className="shadow-xl border-primary/20">
      <CardHeader className="text-center space-y-4">
        <div className="mx-auto relative w-16 h-16">
          <Image 
            src="/klauzen-logo.png" 
            alt="Klauzen.IA Logo" 
            width={64}
            height={64}
            className="object-contain"
          />
        </div>
        <div>
          <CardTitle className="text-2xl font-bold bg-gradient-to-r from-primary to-blue-400 bg-clip-text text-transparent">
            Klauzen.IA
          </CardTitle>
          <CardDescription className="text-muted-foreground">
            {step === 'email' 
              ? 'Crie sua conta e comece sua transformação hoje'
              : 'Complete seu cadastro para começar'}
          </CardDescription>
        </div>
      </CardHeader>
      
      <CardContent>
        <Button
          type="button"
          variant="outline"
          className="w-full mb-4"
          onClick={handleGoogleSignIn}
          disabled={isGoogleLoading || isLoading}
        >
          <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24">
            <path
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              fill="#4285F4"
            />
            <path
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              fill="#34A853"
            />
            <path
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              fill="#FBBC05"
            />
            <path
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              fill="#EA4335"
            />
          </svg>
          {isGoogleLoading ? 'Conectando...' : 'Continuar com Google'}
        </Button>

        <div className="relative mb-4">
          <div className="absolute inset-0 flex items-center">
            <Separator />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-background px-2 text-muted-foreground">
              Ou cadastre-se com email
            </span>
          </div>
        </div>

        {step === 'email' ? (
          <form onSubmit={handleSendCode} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="seu@email.com"
                  value={formData.email}
                  onChange={handleChange}
                  className="pl-10"
                  required
                  disabled={isSendingCode || isGoogleLoading}
                />
              </div>
            </div>

            <Button 
              type="submit" 
              className="w-full btn-hover gradient-primary"
              disabled={isSendingCode || isGoogleLoading}
            >
              {isSendingCode ? 'Enviando código...' : 'Enviar Código de Verificação'}
            </Button>
          </form>
        ) : (
          <form onSubmit={handleCompleteSignup} className="space-y-4">
            <div className="bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg p-3 mb-4">
              <p className="text-sm text-blue-700 dark:text-blue-300">
                Código enviado para: <strong>{formData.email}</strong>
              </p>
              <button
                type="button"
                onClick={() => setStep('email')}
                className="text-xs text-blue-600 dark:text-blue-400 hover:underline mt-1"
              >
                Alterar email
              </button>
            </div>

            <div className="space-y-2">
              <Label htmlFor="verificationCode">Código de Verificação</Label>
              <div className="relative">
                <KeyRound className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  id="verificationCode"
                  name="verificationCode"
                  type="text"
                  placeholder="000000"
                  value={formData.verificationCode}
                  onChange={handleChange}
                  className="pl-10 text-center text-lg tracking-widest"
                  required
                  maxLength={6}
                  disabled={isLoading}
                />
              </div>
              <div className="text-right">
                <button
                  type="button"
                  onClick={handleResendCode}
                  disabled={isSendingCode}
                  className="text-xs text-primary hover:text-primary/80 font-medium disabled:opacity-50"
                >
                  {isSendingCode ? 'Reenviando...' : 'Reenviar código'}
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="name">Nome Completo</Label>
              <div className="relative">
                <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  id="name"
                  name="name"
                  type="text"
                  placeholder="Seu nome completo"
                  value={formData.name}
                  onChange={handleChange}
                  className="pl-10"
                  required
                  disabled={isLoading}
                />
              </div>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="password">Senha</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  id="password"
                  name="password"
                  type="password"
                  placeholder="••••••••"
                  value={formData.password}
                  onChange={handleChange}
                  className="pl-10"
                  required
                  disabled={isLoading}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirmar Senha</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  id="confirmPassword"
                  name="confirmPassword"
                  type="password"
                  placeholder="••••••••"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  className="pl-10"
                  required
                  disabled={isLoading}
                />
              </div>
            </div>

            <Button 
              type="submit" 
              className="w-full btn-hover gradient-primary"
              disabled={isLoading}
            >
              {isLoading ? 'Criando conta...' : 'Criar Conta'}
            </Button>
          </form>
        )}

        <div className="mt-6 text-center text-sm">
          <span className="text-muted-foreground">Já tem uma conta? </span>
          <Link 
            href="/auth/login" 
            className="text-primary hover:text-primary/80 font-medium"
          >
            Fazer login
          </Link>
        </div>
      </CardContent>
    </Card>
  )
}
