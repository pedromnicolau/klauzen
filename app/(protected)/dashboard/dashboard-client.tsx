
'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Dumbbell, Apple, TrendingUp, Calendar, Plus, Droplet, Check, ChevronRight } from 'lucide-react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useToast } from '@/hooks/use-toast'
import { useRouter } from 'next/navigation'
import DashboardAIChat from '@/components/dashboard-ai-chat'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'

interface DashboardClientProps {
  user: any
  hasProfile: boolean
  workoutsCount: number
  mealsCount: number
  routinesCount: number
  activeRoutine: any
  todaySchedule: any
  currentDay: string
  totalWaterToday: number
  workoutCompletions: any[]
  mealCompletions: any[]
}

export default function DashboardClient({
  user,
  hasProfile,
  workoutsCount,
  mealsCount,
  routinesCount,
  activeRoutine,
  todaySchedule,
  currentDay,
  totalWaterToday: initialWaterToday,
  workoutCompletions,
  mealCompletions,
}: DashboardClientProps) {
  const [totalWaterToday, setTotalWaterToday] = useState(initialWaterToday)
  const [waterAmount, setWaterAmount] = useState('')
  const [isWaterDialogOpen, setIsWaterDialogOpen] = useState(false)
  const [isAddingWater, setIsAddingWater] = useState(false)
  const [isWorkoutsModalOpen, setIsWorkoutsModalOpen] = useState(false)
  const [isMealsModalOpen, setIsMealsModalOpen] = useState(false)
  const { toast } = useToast()
  const router = useRouter()

  const dailyWaterGoalMl = (user?.dailyWaterGoal || 2.0) * 1000
  const waterPercentage = Math.min((totalWaterToday / dailyWaterGoalMl) * 100, 100)

  const handleAddWater = async () => {
    const amount = parseFloat(waterAmount)
    
    if (isNaN(amount)) {
      toast({
        title: 'Erro',
        description: 'Por favor, insira um valor válido',
        variant: 'destructive',
      })
      return
    }

    setIsAddingWater(true)

    try {
      const response = await fetch('/api/water-intake', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ amount }),
      })

      if (!response.ok) {
        throw new Error('Erro ao registrar água')
      }

      setTotalWaterToday(prev => prev + amount)
      setWaterAmount('')
      setIsWaterDialogOpen(false)

      toast({
        title: 'Água registrada!',
        description: `${amount > 0 ? '+' : ''}${amount}ml adicionado ao seu consumo diário`,
      })

      router.refresh()
    } catch (error) {
      toast({
        title: 'Erro',
        description: 'Não foi possível registrar o consumo de água',
        variant: 'destructive',
      })
    } finally {
      setIsAddingWater(false)
    }
  }

  const handleToggleMeal = async (mealItemId: string, isCompleted: boolean) => {
    try {
      if (isCompleted) {
        // Remover conclusão
        const response = await fetch(`/api/meal-completions?mealItemId=${mealItemId}`, {
          method: 'DELETE',
        })

        if (!response.ok) {
          throw new Error('Erro ao remover conclusão')
        }
      } else {
        // Adicionar conclusão
        const response = await fetch('/api/meal-completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ mealItemId }),
        })

        if (!response.ok) {
          throw new Error('Erro ao registrar conclusão')
        }
      }

      toast({
        title: isCompleted ? 'Refeição desmarcada' : 'Refeição realizada!',
        description: isCompleted 
          ? 'A refeição foi desmarcada como realizada'
          : 'Refeição marcada como realizada',
      })

      router.refresh()
    } catch (error) {
      toast({
        title: 'Erro',
        description: 'Não foi possível atualizar a refeição',
        variant: 'destructive',
      })
    }
  }

  // Contar treinos concluídos
  const completedWorkoutsCount = todaySchedule?.workouts?.filter((w: any) => 
    workoutCompletions.some(c => c.workoutId === w.workoutId)
  ).length || 0

  const totalWorkoutsToday = todaySchedule?.workouts?.length || 0

  // Contar refeições completadas
  const completedMealsCount = todaySchedule?.meal?.mealItems?.filter((m: any) =>
    mealCompletions.some(c => c.mealItemId === m.id)
  ).length || 0

  const totalMealsToday = todaySchedule?.meal?.mealItems?.length || 0

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">
          Olá, {user?.name ? user.name.split(' ')[0] : 'Atleta'}!
        </h1>
        <p className="text-muted-foreground mt-2">
          Seja bem-vindo.
        </p>
      </div>

      {/* Profile completion notice */}
      {!hasProfile && (
        <Card className="border-yellow-500/50 bg-yellow-500/10">
          <CardHeader>
            <CardTitle className="text-yellow-700 dark:text-yellow-400">
              Complete seu perfil
            </CardTitle>
            <CardDescription>
              Para gerar treinos e dietas personalizados, complete suas informações
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/settings">
              <Button>
                Completar Perfil
              </Button>
            </Link>
          </CardContent>
        </Card>
      )}

      {/* Rotina do dia */}
      <div>
        <h2 className="text-xl font-semibold mb-4">Rotina do dia ({currentDay})</h2>
        
        {!activeRoutine ? (
          <Card className="border-muted">
            <CardContent className="pt-6 text-center">
              <div className="mx-auto w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4">
                <Calendar className="w-8 h-8 text-muted-foreground" />
              </div>
              <p className="text-muted-foreground mb-4">
                Você ainda não tem uma rotina ativa. Crie ou ative uma rotina semanal para acompanhar seu progresso diário.
              </p>
              <Link href="/weekly-routines">
                <Button>
                  Ir para Rotinas Semanais
                </Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 grid-cols-2 lg:grid-cols-3">
            {/* Card de Treinos */}
            <Card 
              className="border-blue-500/30 bg-gradient-to-br from-blue-500/5 to-transparent cursor-pointer hover:border-blue-500/60 transition-colors"
              onClick={() => totalWorkoutsToday > 0 && setIsWorkoutsModalOpen(true)}
            >
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base font-semibold">Treinos</CardTitle>
                  <Dumbbell className="w-5 h-5 text-blue-500" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-1">
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-bold">{completedWorkoutsCount}/{totalWorkoutsToday}</span>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {totalWorkoutsToday === 0 ? 'Nenhum treino hoje' : 'Concluídos'}
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Card de Refeições */}
            <Card 
              className="border-green-500/30 bg-gradient-to-br from-green-500/5 to-transparent cursor-pointer hover:border-green-500/60 transition-colors"
              onClick={() => totalMealsToday > 0 && setIsMealsModalOpen(true)}
            >
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base font-semibold">Refeições</CardTitle>
                  <Apple className="w-5 h-5 text-green-500" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-bold">{completedMealsCount}/{totalMealsToday}</span>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {totalMealsToday === 0 ? 'Nenhuma refeição hoje' : 'Realizadas'}
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Card de Água */}
            <Card className="border-cyan-500/30 bg-gradient-to-br from-cyan-500/5 to-transparent col-span-2 lg:col-span-1">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base font-semibold">Meta de água diária</CardTitle>
                  <Droplet className="w-5 h-5 text-cyan-500" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">0ml</span>
                    <span className="font-semibold">{Math.round(totalWaterToday)}ml</span>
                    <span className="text-muted-foreground">{dailyWaterGoalMl}ml</span>
                  </div>
                  
                  {/* Barra de progresso */}
                  <div className="relative h-3 bg-muted rounded-full overflow-hidden">
                    <div 
                      className="absolute top-0 left-0 h-full bg-gradient-to-r from-cyan-500 to-blue-500 transition-all duration-500"
                      style={{ width: `${waterPercentage}%` }}
                    />
                  </div>

                  {/* Botão de adicionar água */}
                  <Dialog open={isWaterDialogOpen} onOpenChange={setIsWaterDialogOpen}>
                    <DialogTrigger asChild>
                      <Button 
                        size="sm" 
                        className="w-full"
                        variant="outline"
                      >
                        <Plus className="w-4 h-4 mr-1" />
                        Registrar água
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Registrar consumo de água</DialogTitle>
                        <DialogDescription>
                          Adicione a quantidade de água consumida (em ml). Use valores negativos para remover.
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4 py-4">
                        <div className="space-y-2">
                          <Label htmlFor="water-amount">Quantidade (ml)</Label>
                          <Input
                            id="water-amount"
                            type="number"
                            placeholder="Ex: 250"
                            value={waterAmount}
                            onChange={(e) => setWaterAmount(e.target.value)}
                          />
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          <Button 
                            variant="outline" 
                            onClick={() => setWaterAmount('250')}
                            size="sm"
                          >
                            +250ml
                          </Button>
                          <Button 
                            variant="outline" 
                            onClick={() => setWaterAmount('500')}
                            size="sm"
                          >
                            +500ml
                          </Button>
                          <Button 
                            variant="outline" 
                            onClick={() => setWaterAmount('1000')}
                            size="sm"
                          >
                            +1L
                          </Button>
                        </div>
                      </div>
                      <DialogFooter>
                        <Button
                          onClick={handleAddWater}
                          disabled={isAddingWater || !waterAmount}
                        >
                          {isAddingWater ? 'Registrando...' : 'Confirmar'}
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Modal de Treinos */}
        <Dialog open={isWorkoutsModalOpen} onOpenChange={setIsWorkoutsModalOpen}>
          <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-2xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Treinos de Hoje</DialogTitle>
              <DialogDescription>
                Selecione um treino para iniciar
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3">
              {todaySchedule?.workouts?.map((workoutDay: any) => {
                const isCompleted = workoutCompletions.some(c => c.workoutId === workoutDay.workoutId)
                return (
                  <Link 
                    key={workoutDay.id} 
                    href={`/workouts?workoutId=${workoutDay.workoutId}`}
                    onClick={() => setIsWorkoutsModalOpen(false)}
                  >
                    <Card className="cursor-pointer hover:border-primary transition-colors">
                      <CardHeader className="pb-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            {isCompleted && (
                              <div className="w-8 h-8 rounded-full bg-green-500 flex items-center justify-center">
                                <Check className="w-5 h-5 text-white" />
                              </div>
                            )}
                            <div>
                              <CardTitle className="text-base">
                                {workoutDay.workout?.name || 'Treino sem nome'}
                              </CardTitle>
                              {workoutDay.workout?.description && (
                                <p className="text-sm text-muted-foreground mt-1">
                                  {workoutDay.workout.description}
                                </p>
                              )}
                            </div>
                          </div>
                          <ChevronRight className="w-5 h-5 text-muted-foreground" />
                        </div>
                      </CardHeader>
                    </Card>
                  </Link>
                )
              })}
            </div>
          </DialogContent>
        </Dialog>

        {/* Modal de Refeições */}
        <Dialog open={isMealsModalOpen} onOpenChange={setIsMealsModalOpen}>
          <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-2xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Refeições de Hoje</DialogTitle>
              <DialogDescription>
                Marque as refeições que você já fez
              </DialogDescription>
            </DialogHeader>
            {todaySchedule?.meal && (
              <Accordion type="single" collapsible className="w-full">
                {todaySchedule.meal.mealItems.map((mealItem: any) => {
                  const isCompleted = mealCompletions.some(c => c.mealItemId === mealItem.id)
                  return (
                    <AccordionItem key={mealItem.id} value={mealItem.id}>
                      <AccordionTrigger className="hover:no-underline">
                        <div className="flex items-center gap-3 w-full">
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              handleToggleMeal(mealItem.id, isCompleted)
                            }}
                            className="flex-shrink-0"
                          >
                            <div className={`w-6 h-6 rounded border flex items-center justify-center ${
                              isCompleted ? 'bg-green-500 border-green-500' : 'border-muted-foreground'
                            }`}>
                              {isCompleted && <Check className="w-4 h-4 text-white" />}
                            </div>
                          </button>
                          <span className={`font-medium ${isCompleted ? 'line-through text-muted-foreground' : ''}`}>
                            {mealItem.name}
                          </span>
                        </div>
                      </AccordionTrigger>
                      <AccordionContent>
                        {mealItem.foods && mealItem.foods.length > 0 ? (
                          <div className="space-y-2 pl-9 pt-2">
                            {mealItem.foods.map((food: any) => (
                              <div key={food.id} className="flex items-start gap-2 text-sm">
                                <span className="text-muted-foreground">•</span>
                                <div>
                                  <p className="font-medium">{food.name}</p>
                                  <p className="text-xs text-muted-foreground">
                                    {food.quantity} {food.unit} - {food.calories || 0} kcal
                                  </p>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-sm text-muted-foreground pl-9">Nenhum alimento cadastrado</p>
                        )}
                      </AccordionContent>
                    </AccordionItem>
                  )
                })}
              </Accordion>
            )}
          </DialogContent>
        </Dialog>
      </div>

      {/* Ações Rápidas - Oculto no mobile */}
      <div className="hidden md:block">
        <h2 className="text-xl font-semibold mb-4">Ações Rápidas</h2>
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          <Link href="/workouts">
            <Card className="hover:border-primary transition-colors cursor-pointer h-full">
              <CardHeader>
                <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mb-2">
                  <Dumbbell className="w-6 h-6 text-primary" />
                </div>
                <CardTitle>Treinos</CardTitle>
                <CardDescription>
                  {workoutsCount} {workoutsCount === 1 ? 'treino criado' : 'treinos criados'}
                </CardDescription>
              </CardHeader>
            </Card>
          </Link>

          <Link href="/nutrition">
            <Card className="hover:border-primary transition-colors cursor-pointer h-full">
              <CardHeader>
                <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mb-2">
                  <Apple className="w-6 h-6 text-primary" />
                </div>
                <CardTitle>Dietas</CardTitle>
                <CardDescription>
                  {mealsCount} {mealsCount === 1 ? 'dieta criada' : 'dietas criadas'}
                </CardDescription>
              </CardHeader>
            </Card>
          </Link>

          <Link href="/weekly-routines">
            <Card className="hover:border-primary transition-colors cursor-pointer h-full">
              <CardHeader>
                <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mb-2">
                  <Calendar className="w-6 h-6 text-primary" />
                </div>
                <CardTitle>Rotinas</CardTitle>
                <CardDescription>
                  {routinesCount} {routinesCount === 1 ? 'rotina criada' : 'rotinas criadas'}
                </CardDescription>
              </CardHeader>
            </Card>
          </Link>

          <Link href="/progress">
            <Card className="hover:border-primary transition-colors cursor-pointer h-full">
              <CardHeader>
                <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mb-2">
                  <TrendingUp className="w-6 h-6 text-primary" />
                </div>
                <CardTitle>Progresso</CardTitle>
                <CardDescription>
                  Acompanhe sua evolução
                </CardDescription>
              </CardHeader>
            </Card>
          </Link>

          {/* Assistente Virtual - Mobile: full width, Desktop: normal grid */}
          <div className="col-span-2 lg:col-span-4">
            <h2 className="text-xl font-semibold mb-4">Assistente Virtual</h2>
            <DashboardAIChat />
          </div>
        </div>
      </div>
    </div>
  )
}
