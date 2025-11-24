
'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useToast } from '@/hooks/use-toast'
import { Loader2, Trash2, AlertTriangle, Lock, Mail, Droplet, KeyRound } from 'lucide-react'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog'
import { signOut, useSession } from 'next-auth/react'

export default function SettingsPage() {
  const router = useRouter()
  const { toast } = useToast()
  const { data: session, status } = useSession() || {}
  const [isLoading, setIsLoading] = useState(false)
  const [isFetching, setIsFetching] = useState(true)
  const [isDeleting, setIsDeleting] = useState(false)
  const [isChangingEmail, setIsChangingEmail] = useState(false)
  const [isChangingPassword, setIsChangingPassword] = useState(false)
  const [isSendingEmailCode, setIsSendingEmailCode] = useState(false)
  const [isSendingPasswordCode, setIsSendingPasswordCode] = useState(false)
  const [emailCodeSent, setEmailCodeSent] = useState(false)
  const [passwordCodeSent, setPasswordCodeSent] = useState(false)
  
  const [formData, setFormData] = useState({
    name: '',
    age: '',
    weight: '',
    height: '',
    gender: '',
    goal: '',
    fitnessLevel: '',
    dietPreference: '',
    dailyWaterGoal: '',
    preparationTime: '',
  })

  const [emailData, setEmailData] = useState({
    newEmail: '',
    password: '',
    verificationCode: '',
  })

  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
    verificationCode: '',
  })

  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const res = await fetch('/api/user/profile')
        if (res.ok) {
          const data = await res.json()
          setFormData({
            name: data.name || '',
            age: data.age?.toString() || '',
            weight: data.weight?.toString() || '',
            height: data.height?.toString() || '',
            gender: data.gender || '',
            goal: data.goal || '',
            fitnessLevel: data.fitnessLevel || '',
            dietPreference: data.dietPreference || '',
            dailyWaterGoal: data.dailyWaterGoal?.toString() || '2.0',
            preparationTime: data.preparationTime?.toString() || '10',
          })
        }
      } catch (error) {
        console.error('Error fetching profile:', error)
      } finally {
        setIsFetching(false)
      }
    }

    fetchUserData()
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!formData.name || !formData.age || !formData.weight || !formData.height || !formData.gender ||
        !formData.goal || !formData.fitnessLevel || !formData.dietPreference || !formData.dailyWaterGoal || !formData.preparationTime) {
      toast({
        title: "Erro",
        description: "Por favor, preencha todos os campos",
        variant: "destructive",
      })
      return
    }

    setIsLoading(true)

    try {
      const res = await fetch('/api/user/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name,
          age: parseInt(formData.age),
          weight: parseFloat(formData.weight),
          height: parseFloat(formData.height),
          gender: formData.gender,
          goal: formData.goal,
          fitnessLevel: formData.fitnessLevel,
          dietPreference: formData.dietPreference,
          dailyWaterGoal: parseFloat(formData.dailyWaterGoal),
          preparationTime: parseInt(formData.preparationTime),
        }),
      })

      if (res.ok) {
        toast({
          title: "Sucesso!",
          description: "Perfil atualizado com sucesso",
        })
        router.push('/dashboard')
        router.refresh()
      } else {
        throw new Error('Failed to update profile')
      }
    } catch (error) {
      toast({
        title: "Erro",
        description: "Não foi possível atualizar o perfil",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleSendEmailCode = async () => {
    if (!emailData.newEmail) {
      toast({
        title: "Erro",
        description: "Por favor, insira o novo email",
        variant: "destructive",
      })
      return
    }

    // Validar formato do email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(emailData.newEmail)) {
      toast({
        title: "Erro",
        description: "Email inválido",
        variant: "destructive",
      })
      return
    }

    setIsSendingEmailCode(true)

    try {
      const response = await fetch('/api/auth/send-verification-code', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: emailData.newEmail,
          type: 'change_email',
        }),
      })

      const data = await response.json()

      if (response.ok) {
        toast({
          title: "Código enviado!",
          description: `Um código de verificação foi enviado para ${emailData.newEmail}`,
        })
        setEmailCodeSent(true)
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
      setIsSendingEmailCode(false)
    }
  }

  const handleChangeEmail = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!emailData.newEmail || !emailData.password || !emailData.verificationCode) {
      toast({
        title: "Erro",
        description: "Por favor, preencha todos os campos",
        variant: "destructive",
      })
      return
    }

    if (!emailCodeSent) {
      toast({
        title: "Erro",
        description: "Por favor, solicite o código de verificação primeiro",
        variant: "destructive",
      })
      return
    }

    setIsChangingEmail(true)

    try {
      const res = await fetch('/api/user/change-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(emailData),
      })

      const data = await res.json()

      if (res.ok) {
        toast({
          title: "Sucesso!",
          description: data.message || "Email alterado com sucesso!",
        })
        
        // Fazer logout após alterar o email
        await signOut({ redirect: false })
        router.push('/auth/login')
      } else {
        toast({
          title: "Erro",
          description: data.error || "Não foi possível alterar o email",
          variant: "destructive",
        })
      }
    } catch (error) {
      toast({
        title: "Erro",
        description: "Não foi possível alterar o email",
        variant: "destructive",
      })
    } finally {
      setIsChangingEmail(false)
      setEmailData({ newEmail: '', password: '', verificationCode: '' })
      setEmailCodeSent(false)
    }
  }

  const handleSendPasswordCode = async () => {
    if (!session?.user?.email) {
      toast({
        title: "Erro",
        description: "Sessão inválida. Por favor, faça login novamente.",
        variant: "destructive",
      })
      return
    }

    setIsSendingPasswordCode(true)

    try {
      const response = await fetch('/api/auth/send-verification-code', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: session.user.email,
          type: 'change_password',
        }),
      })

      const data = await response.json()

      if (response.ok) {
        toast({
          title: "Código enviado!",
          description: `Um código de verificação foi enviado para ${session.user.email}`,
        })
        setPasswordCodeSent(true)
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
      setIsSendingPasswordCode(false)
    }
  }

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!passwordData.currentPassword || !passwordData.newPassword || !passwordData.confirmPassword || !passwordData.verificationCode) {
      toast({
        title: "Erro",
        description: "Por favor, preencha todos os campos",
        variant: "destructive",
      })
      return
    }

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      toast({
        title: "Erro",
        description: "As senhas não coincidem",
        variant: "destructive",
      })
      return
    }

    if (passwordData.newPassword.length < 6) {
      toast({
        title: "Erro",
        description: "A nova senha deve ter pelo menos 6 caracteres",
        variant: "destructive",
      })
      return
    }

    if (!passwordCodeSent) {
      toast({
        title: "Erro",
        description: "Por favor, solicite o código de verificação primeiro",
        variant: "destructive",
      })
      return
    }

    setIsChangingPassword(true)

    try {
      const res = await fetch('/api/user/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentPassword: passwordData.currentPassword,
          newPassword: passwordData.newPassword,
          verificationCode: passwordData.verificationCode,
        }),
      })

      const data = await res.json()

      if (res.ok) {
        toast({
          title: "Sucesso!",
          description: data.message || "Senha alterada com sucesso!",
        })
        setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '', verificationCode: '' })
        setPasswordCodeSent(false)
      } else {
        toast({
          title: "Erro",
          description: data.error || "Não foi possível alterar a senha",
          variant: "destructive",
        })
      }
    } catch (error) {
      toast({
        title: "Erro",
        description: "Não foi possível alterar a senha",
        variant: "destructive",
      })
    } finally {
      setIsChangingPassword(false)
    }
  }

  const handleDeleteAccount = async () => {
    setIsDeleting(true)

    try {
      const res = await fetch('/api/user/delete-account', {
        method: 'DELETE',
      })

      if (res.ok) {
        toast({
          title: "Conta deletada",
          description: "Sua conta foi excluída com sucesso",
        })
        
        // Fazer logout e redirecionar
        await signOut({ redirect: false })
        router.push('/')
      } else {
        throw new Error('Failed to delete account')
      }
    } catch (error) {
      toast({
        title: "Erro",
        description: "Não foi possível deletar a conta",
        variant: "destructive",
      })
    } finally {
      setIsDeleting(false)
    }
  }

  if (isFetching || status === 'loading') {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Configurações</h1>
        <p className="text-muted-foreground mt-2">
          Atualize suas informações pessoais e preferências
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Informações Pessoais</CardTitle>
          <CardDescription>
            Essas informações são usadas para personalizar seus treinos e dietas
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="name">Nome Completo</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Seu nome"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="age">Idade</Label>
                <Input
                  id="age"
                  type="number"
                  min="12"
                  max="120"
                  value={formData.age}
                  onChange={(e) => setFormData({ ...formData, age: e.target.value })}
                  placeholder="25"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="weight">Peso (kg)</Label>
                <Input
                  id="weight"
                  type="number"
                  step="0.1"
                  min="30"
                  max="300"
                  value={formData.weight}
                  onChange={(e) => setFormData({ ...formData, weight: e.target.value })}
                  placeholder="70.0"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="height">Altura (cm)</Label>
                <Input
                  id="height"
                  type="number"
                  min="100"
                  max="250"
                  value={formData.height}
                  onChange={(e) => setFormData({ ...formData, height: e.target.value })}
                  placeholder="175"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="gender">Gênero</Label>
              <Select value={formData.gender} onValueChange={(value) => setFormData({ ...formData, gender: value })}>
                <SelectTrigger id="gender">
                  <SelectValue placeholder="Selecione seu gênero" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Masculino">Masculino</SelectItem>
                  <SelectItem value="Feminino">Feminino</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="goal">Objetivo</Label>
              <Select value={formData.goal} onValueChange={(value) => setFormData({ ...formData, goal: value })}>
                <SelectTrigger id="goal">
                  <SelectValue placeholder="Selecione seu objetivo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ganho-massa">Ganho de Massa Muscular</SelectItem>
                  <SelectItem value="emagrecimento">Emagrecimento</SelectItem>
                  <SelectItem value="manutencao">Manutenção</SelectItem>
                  <SelectItem value="definicao">Definição Muscular</SelectItem>
                  <SelectItem value="saude">Saúde e Bem-estar</SelectItem>
                  <SelectItem value="ganhar-forca">Ganhar Força</SelectItem>
                  <SelectItem value="melhorar-resistencia">Melhorar a Resistência</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="water" className="flex items-center gap-2">
                <Droplet className="w-4 h-4 text-blue-500" />
                Meta Diária de Água (litros)
              </Label>
              <Input
                id="water"
                type="number"
                step="0.1"
                min="0.5"
                max="10"
                value={formData.dailyWaterGoal}
                onChange={(e) => setFormData({ ...formData, dailyWaterGoal: e.target.value })}
                placeholder="2.0"
              />
              <p className="text-xs text-muted-foreground">
                Recomendado: 2 a 3 litros por dia
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="preparation">Tempo de Preparação (segundos)</Label>
              <Input
                id="preparation"
                type="number"
                min="0"
                max="60"
                value={formData.preparationTime}
                onChange={(e) => setFormData({ ...formData, preparationTime: e.target.value })}
                placeholder="10"
              />
              <p className="text-xs text-muted-foreground">
                Tempo de preparação antes de iniciar cada exercício (0-60 segundos)
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="fitness">Nível de Treino</Label>
              <Select value={formData.fitnessLevel} onValueChange={(value) => setFormData({ ...formData, fitnessLevel: value })}>
                <SelectTrigger id="fitness">
                  <SelectValue placeholder="Selecione seu nível" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="iniciante">Iniciante</SelectItem>
                  <SelectItem value="intermediario">Intermediário</SelectItem>
                  <SelectItem value="avancado">Avançado</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="diet">Preferência Alimentar</Label>
              <Select value={formData.dietPreference} onValueChange={(value) => setFormData({ ...formData, dietPreference: value })}>
                <SelectTrigger id="diet">
                  <SelectValue placeholder="Selecione sua preferência" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="onivoro">Onívoro</SelectItem>
                  <SelectItem value="vegetariano">Vegetariano</SelectItem>
                  <SelectItem value="vegano">Vegano</SelectItem>
                  <SelectItem value="low-carb">Low Carb</SelectItem>
                  <SelectItem value="cetogenica">Cetogênica</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Salvando...
                </>
              ) : (
                'Salvar Alterações'
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Seção de Segurança */}
      <div className="grid gap-6 mt-6">
        {/* Alteração de Email */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Mail className="w-5 h-5 text-primary" />
              <CardTitle>Alterar Email</CardTitle>
            </div>
            <CardDescription>
              Altere o email associado à sua conta. Você precisará fazer login novamente após a alteração.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleChangeEmail} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="newEmail">Novo Email</Label>
                <div className="flex gap-2">
                  <Input
                    id="newEmail"
                    type="email"
                    value={emailData.newEmail}
                    onChange={(e) => setEmailData({ ...emailData, newEmail: e.target.value })}
                    placeholder="novo@email.com"
                    disabled={isChangingEmail || emailCodeSent}
                    className="flex-1"
                  />
                  <Button
                    type="button"
                    onClick={handleSendEmailCode}
                    disabled={isSendingEmailCode || isChangingEmail || emailCodeSent || !emailData.newEmail}
                    variant="outline"
                  >
                    {isSendingEmailCode ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : emailCodeSent ? (
                      'Código Enviado ✓'
                    ) : (
                      'Enviar Código'
                    )}
                  </Button>
                </div>
              </div>
              
              {emailCodeSent && (
                <div className="bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
                  <p className="text-sm text-blue-700 dark:text-blue-300">
                    ✓ Código enviado para <strong>{emailData.newEmail}</strong>
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setEmailCodeSent(false)
                      setEmailData({ ...emailData, verificationCode: '' })
                    }}
                    className="text-xs text-blue-600 dark:text-blue-400 hover:underline mt-1"
                  >
                    Alterar email
                  </button>
                </div>
              )}
              
              {emailCodeSent && (
                <div className="space-y-2">
                  <Label htmlFor="emailVerificationCode">Código de Verificação</Label>
                  <div className="relative">
                    <KeyRound className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="emailVerificationCode"
                      type="text"
                      value={emailData.verificationCode}
                      onChange={(e) => setEmailData({ ...emailData, verificationCode: e.target.value })}
                      placeholder="000000"
                      className="pl-10 text-center text-lg tracking-widest"
                      maxLength={6}
                      disabled={isChangingEmail}
                    />
                  </div>
                  <div className="text-right">
                    <button
                      type="button"
                      onClick={handleSendEmailCode}
                      disabled={isSendingEmailCode}
                      className="text-xs text-primary hover:text-primary/80 font-medium disabled:opacity-50"
                    >
                      {isSendingEmailCode ? 'Reenviando...' : 'Reenviar código'}
                    </button>
                  </div>
                </div>
              )}
              
              <div className="space-y-2">
                <Label htmlFor="emailPassword">Senha Atual (para confirmar)</Label>
                <Input
                  id="emailPassword"
                  type="password"
                  value={emailData.password}
                  onChange={(e) => setEmailData({ ...emailData, password: e.target.value })}
                  placeholder="Digite sua senha"
                  disabled={isChangingEmail}
                />
              </div>
              
              <Button type="submit" disabled={isChangingEmail || !emailCodeSent} className="w-full">
                {isChangingEmail ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Alterando...
                  </>
                ) : (
                  <>
                    <Mail className="mr-2 h-4 w-4" />
                    Alterar Email
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Alteração de Senha */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Lock className="w-5 h-5 text-primary" />
              <CardTitle>Alterar Senha</CardTitle>
            </div>
            <CardDescription>
              Altere sua senha para manter sua conta segura. Um código de verificação será enviado para seu email.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleChangePassword} className="space-y-4">
              {!passwordCodeSent ? (
                <div className="space-y-4">
                  <p className="text-sm text-muted-foreground">
                    Para sua segurança, você precisará confirmar a mudança com um código enviado para <strong>{session?.user?.email}</strong>
                  </p>
                  <Button
                    type="button"
                    onClick={handleSendPasswordCode}
                    disabled={isSendingPasswordCode}
                    variant="outline"
                    className="w-full"
                  >
                    {isSendingPasswordCode ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Enviando código...
                      </>
                    ) : (
                      <>
                        <Mail className="mr-2 h-4 w-4" />
                        Enviar Código de Verificação
                      </>
                    )}
                  </Button>
                </div>
              ) : (
                <>
                  <div className="bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
                    <p className="text-sm text-blue-700 dark:text-blue-300">
                      ✓ Código enviado para <strong>{session?.user?.email}</strong>
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setPasswordCodeSent(false)
                        setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '', verificationCode: '' })
                      }}
                      className="text-xs text-blue-600 dark:text-blue-400 hover:underline mt-1"
                    >
                      Cancelar mudança de senha
                    </button>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="passwordVerificationCode">Código de Verificação</Label>
                    <div className="relative">
                      <KeyRound className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="passwordVerificationCode"
                        type="text"
                        value={passwordData.verificationCode}
                        onChange={(e) => setPasswordData({ ...passwordData, verificationCode: e.target.value })}
                        placeholder="000000"
                        className="pl-10 text-center text-lg tracking-widest"
                        maxLength={6}
                        disabled={isChangingPassword}
                      />
                    </div>
                    <div className="text-right">
                      <button
                        type="button"
                        onClick={handleSendPasswordCode}
                        disabled={isSendingPasswordCode}
                        className="text-xs text-primary hover:text-primary/80 font-medium disabled:opacity-50"
                      >
                        {isSendingPasswordCode ? 'Reenviando...' : 'Reenviar código'}
                      </button>
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="currentPassword">Senha Atual</Label>
                    <Input
                      id="currentPassword"
                      type="password"
                      value={passwordData.currentPassword}
                      onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                      placeholder="Digite sua senha atual"
                      disabled={isChangingPassword}
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="newPassword">Nova Senha</Label>
                    <Input
                      id="newPassword"
                      type="password"
                      value={passwordData.newPassword}
                      onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                      placeholder="Digite sua nova senha (mín. 6 caracteres)"
                      disabled={isChangingPassword}
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="confirmPassword">Confirmar Nova Senha</Label>
                    <Input
                      id="confirmPassword"
                      type="password"
                      value={passwordData.confirmPassword}
                      onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                      placeholder="Digite novamente sua nova senha"
                      disabled={isChangingPassword}
                    />
                  </div>
                  
                  <Button type="submit" disabled={isChangingPassword} className="w-full">
                    {isChangingPassword ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Alterando...
                      </>
                    ) : (
                      <>
                        <Lock className="mr-2 h-4 w-4" />
                        Alterar Senha
                      </>
                    )}
                  </Button>
                </>
              )}
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Danger Zone */}
      <Card className="border-destructive mt-6">
        <CardHeader>
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-destructive" />
            <CardTitle className="text-destructive">Zona de Perigo</CardTitle>
          </div>
          <CardDescription>
            Ações irreversíveis. Proceda com cautela.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive" className="w-full" disabled={isDeleting}>
                {isDeleting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Excluindo...
                  </>
                ) : (
                  <>
                    <Trash2 className="mr-2 h-4 w-4" />
                    Excluir Conta Permanentemente
                  </>
                )}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Tem certeza absoluta?</AlertDialogTitle>
                <AlertDialogDescription>
                  Esta ação não pode ser desfeita. Isso irá excluir permanentemente sua conta
                  e remover todos os seus dados dos nossos servidores, incluindo:
                  <ul className="list-disc list-inside mt-2 space-y-1">
                    <li>Todos os seus treinos</li>
                    <li>Todos os seus planos alimentares</li>
                    <li>Todo o seu histórico de progresso</li>
                    <li>Todas as suas rotinas semanais</li>
                  </ul>
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction
                  onClick={handleDeleteAccount}
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                >
                  Sim, excluir minha conta
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </CardContent>
      </Card>
    </div>
  )
}
