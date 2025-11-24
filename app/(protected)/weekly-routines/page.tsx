'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useToast } from '@/hooks/use-toast'
import { Calendar, Loader2, Sparkles, Pencil, Trash2, Plus, CheckCircle2, Circle } from 'lucide-react'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import AIGeneratorChat from '@/components/ai-chat-generator'
import ManualRoutineForm from '@/components/manual-routine-form'

type WeeklyRoutineDay = {
  id: string
  dayOfWeek: string
  meal?: {
    id: string
    planName: string
  }
  workouts: Array<{
    id: string
    workout: {
      id: string
      name: string
      description?: string
    }
  }>
}

type WeeklyRoutine = {
  id: string
  name: string
  description?: string
  isActive: boolean
  schedule?: any
  days?: WeeklyRoutineDay[]
  createdAt: string
}

const daysOfWeek = [
  { key: 'monday', label: 'Segunda' },
  { key: 'tuesday', label: 'Terça' },
  { key: 'wednesday', label: 'Quarta' },
  { key: 'thursday', label: 'Quinta' },
  { key: 'friday', label: 'Sexta' },
  { key: 'saturday', label: 'Sábado' },
  { key: 'sunday', label: 'Domingo' },
]

export default function WeeklyRoutinesPage() {
  const { toast } = useToast()
  const [routines, setRoutines] = useState<WeeklyRoutine[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [selectedRoutine, setSelectedRoutine] = useState<WeeklyRoutine | null>(null)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isChatOpen, setIsChatOpen] = useState(false)
  const [isManualFormOpen, setIsManualFormOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [routineToDelete, setRoutineToDelete] = useState<string | null>(null)
  const [isEditDayDialogOpen, setIsEditDayDialogOpen] = useState(false)
  const [editingDay, setEditingDay] = useState<{ dayId: string, dayOfWeek: string, workoutIds: string[], mealId: string | null } | null>(null)
  const [allWorkouts, setAllWorkouts] = useState<Array<{ id: string, name: string }>>([])
  const [allMeals, setAllMeals] = useState<Array<{ id: string, planName: string }>>([])
  const [selectedWorkoutsForDay, setSelectedWorkoutsForDay] = useState<string[]>([])
  const [selectedMealForDay, setSelectedMealForDay] = useState<string>('')

  useEffect(() => {
    fetchRoutines()
    fetchAllWorkoutsAndMeals()
  }, [])

  const fetchAllWorkoutsAndMeals = async () => {
    try {
      const [workoutsRes, mealsRes] = await Promise.all([
        fetch('/api/workouts'),
        fetch('/api/meals'),
      ])

      if (workoutsRes.ok) {
        const workouts = await workoutsRes.json()
        setAllWorkouts(workouts.map((w: any) => ({ id: w.id, name: w.name })))
      }

      if (mealsRes.ok) {
        const meals = await mealsRes.json()
        setAllMeals(meals.map((m: any) => ({ id: m.id, planName: m.planName })))
      }
    } catch (error) {
      console.error('Error fetching workouts and meals:', error)
    }
  }

  const fetchRoutines = async () => {
    try {
      const res = await fetch('/api/weekly-routines')
      if (res.ok) {
        const data = await res.json()
        setRoutines(data)
      }
    } catch (error) {
      console.error('Error fetching routines:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const loadRoutineDays = async (routineId: string) => {
    try {
      const res = await fetch(`/api/weekly-routines/${routineId}/days`)
      if (res.ok) {
        const days = await res.json()
        return days
      }
    } catch (error) {
      console.error('Error loading routine days:', error)
    }
    return []
  }

  const handleViewRoutine = async (routine: WeeklyRoutine) => {
    const days = await loadRoutineDays(routine.id)
    setSelectedRoutine({ ...routine, days })
    setIsDialogOpen(true)
  }

  const handleEditDay = (day: WeeklyRoutineDay) => {
    const workoutIds = day.workouts.map(w => w.workout.id)
    const mealId = day.meal?.id || null

    setEditingDay({
      dayId: day.id,
      dayOfWeek: day.dayOfWeek,
      workoutIds,
      mealId,
    })
    setSelectedWorkoutsForDay(workoutIds)
    setSelectedMealForDay(mealId || '')
    setIsEditDayDialogOpen(true)
  }

  const handleSaveDay = async () => {
    if (!editingDay || !selectedRoutine) return

    try {
      const res = await fetch(`/api/weekly-routines/${selectedRoutine.id}/days/${editingDay.dayId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workoutIds: selectedWorkoutsForDay,
          mealId: selectedMealForDay || null,
        }),
      })

      if (res.ok) {
        toast({
          title: "Dia atualizado! ✅",
          description: "As alterações foram salvas com sucesso",
        })
        setIsEditDayDialogOpen(false)
        // Recarregar a rotina
        const days = await loadRoutineDays(selectedRoutine.id)
        setSelectedRoutine({ ...selectedRoutine, days })
      } else {
        throw new Error('Failed to update day')
      }
    } catch (error) {
      console.error('Error updating day:', error)
      toast({
        title: "Erro",
        description: "Não foi possível atualizar o dia",
        variant: "destructive",
      })
    }
  }

  const handleActivateRoutine = async (routineId: string) => {
    try {
      const res = await fetch(`/api/weekly-routines/${routineId}/activate`, {
        method: 'POST',
      })

      if (res.ok) {
        await fetchRoutines()
        toast({
          title: "Rotina ativada! ✅",
          description: "Esta rotina agora está definida como ativa",
        })
      }
    } catch (error) {
      toast({
        title: "Erro ao ativar",
        description: "Não foi possível ativar a rotina",
        variant: "destructive",
      })
    }
  }

  const handleDeleteRoutine = async (routineId: string) => {
    try {
      const res = await fetch(`/api/weekly-routines/${routineId}`, {
        method: 'DELETE',
      })

      if (res.ok) {
        setRoutines(routines.filter(r => r.id !== routineId))
        setIsDialogOpen(false)
        setIsDeleteDialogOpen(false)
        toast({
          title: "Rotina excluída! 🗑️",
          description: "A rotina semanal foi removida com sucesso",
        })
      }
    } catch (error) {
      toast({
        title: "Erro ao excluir",
        description: "Não foi possível excluir a rotina",
        variant: "destructive",
      })
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Rotinas Semanais</h1>
          <p className="text-muted-foreground mt-2">
            Crie e gerencie seus planejamentos semanais completos de treino e nutrição
          </p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-2">
        <Button onClick={() => setIsManualFormOpen(true)} variant="outline" className="w-full sm:w-auto whitespace-nowrap">
          <Plus className="mr-2 h-4 w-4" />
          Criar Rotina Manualmente
        </Button>
        <Button onClick={() => setIsChatOpen(true)} className="w-full sm:w-auto whitespace-nowrap">
          <Sparkles className="mr-2 h-4 w-4" />
          Gerar com IA
        </Button>
      </div>

      <ManualRoutineForm
        isOpen={isManualFormOpen}
        onClose={() => setIsManualFormOpen(false)}
        onSuccess={fetchRoutines}
      />

      <AIGeneratorChat
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        onSuccess={fetchRoutines}
        title="Gerar Rotina Semanal Completa"
        description="Descreva o tipo de rotina semanal que você deseja (treinos + nutrição). Por exemplo: 'Quero uma rotina de hipertrofia 5x por semana com dieta de 3000 calorias'"
        placeholder="Exemplo: Rotina de calistenia 4x semana com dieta vegetariana..."
        icon={<Calendar className="w-5 h-5 text-primary" />}
        apiEndpoint="/api/weekly-routines/generate"
        successMessage="✅ Perfeito! Sua rotina semanal completa foi gerada com sucesso! Você pode fechar esse diálogo e visualizar sua nova rotina."
      />

      {routines.length === 0 ? (
        <Card className="text-center py-12">
          <CardContent>
            <Calendar className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
            <CardTitle className="mb-2">Nenhuma rotina semanal encontrada</CardTitle>
            <CardDescription className="mb-6">
              Crie sua primeira rotina manualmente ou gere com IA
            </CardDescription>
            <div className="flex flex-col sm:flex-row gap-2 justify-center">
              <Button onClick={() => setIsManualFormOpen(true)} variant="outline" className="w-full sm:w-auto">
                <Plus className="mr-2 h-4 w-4" />
                Criar Manualmente
              </Button>
              <Button onClick={() => setIsChatOpen(true)} className="w-full sm:w-auto">
                <Sparkles className="mr-2 h-4 w-4" />
                Gerar com IA
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {routines.map((routine) => {
            const workoutDays = routine.schedule 
              ? Object.keys(routine.schedule).filter(
                  day => routine.schedule[day]?.workoutName !== 'Descanso'
                ).length
              : 0

            return (
              <Card
                key={routine.id}
                className={`hover:border-primary transition-colors cursor-pointer ${
                  routine.isActive ? 'border-primary/50 bg-gradient-to-br from-primary/5 to-primary/10' : ''
                }`}
                onClick={() => handleViewRoutine(routine)}
              >
                <CardHeader>
                  <div className="flex items-start justify-between mb-2">
                    <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                      <Calendar className="w-6 h-6 text-primary" />
                    </div>
                    {routine.isActive && (
                      <Badge className="bg-primary">
                        <CheckCircle2 className="w-3 h-3 mr-1" />
                        Ativa
                      </Badge>
                    )}
                  </div>
                  <CardTitle>{routine.name}</CardTitle>
                  <CardDescription>{routine.description || 'Rotina personalizada'}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <span>{workoutDays} dias de treino</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    Criado em {new Date(routine.createdAt).toLocaleDateString('pt-BR')}
                  </p>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-4xl max-h-[85vh] overflow-y-auto overflow-x-hidden">
          <DialogHeader>
            <div className="flex items-center justify-between">
              <div>
                <DialogTitle className="flex items-center gap-2">
                  {selectedRoutine?.name}
                  {selectedRoutine?.isActive && (
                    <Badge className="bg-primary">
                      <CheckCircle2 className="w-3 h-3 mr-1" />
                      Ativa
                    </Badge>
                  )}
                </DialogTitle>
                <DialogDescription>{selectedRoutine?.description}</DialogDescription>
              </div>
            </div>
          </DialogHeader>

          {selectedRoutine && (
            <div className="flex gap-2 pt-2">
              {!selectedRoutine.isActive && (
                <Button 
                  size="lg" 
                  variant="outline"
                  onClick={() => handleActivateRoutine(selectedRoutine.id)}
                >
                  <CheckCircle2 className="mr-2 h-5 w-5" />
                  Marcar como Ativa
                </Button>
              )}
              <Button 
                size="lg" 
                variant="outline"
                onClick={() => {
                  setRoutineToDelete(selectedRoutine.id)
                  setIsDeleteDialogOpen(true)
                }}
              >
                <Trash2 className="mr-2 h-5 w-5 text-destructive" />
                Excluir
              </Button>
            </div>
          )}

          <div className="space-y-4 mt-4">
            {selectedRoutine?.days && selectedRoutine.days.length > 0 ? (
              daysOfWeek.map(({ key, label }) => {
                const day = selectedRoutine.days?.find(d => d.dayOfWeek === key)
                
                if (!day) return null

                return (
                  <Card key={key} className="border-2">
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-lg">{label}</CardTitle>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={(e) => {
                            e.stopPropagation()
                            handleEditDay(day)
                          }}
                        >
                          <Pencil className="h-4 w-4 mr-1" />
                          Editar
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {day.workouts.length > 0 && (
                        <div>
                          <p className="text-sm font-medium mb-2">Treinos:</p>
                          {day.workouts.map((workoutAssignment, idx) => (
                            <div key={idx} className="border-l-2 border-primary pl-3 mb-2">
                              <p className="font-medium text-sm">
                                {workoutAssignment.workout.name}
                              </p>
                              {workoutAssignment.workout.description && (
                                <p className="text-xs text-muted-foreground">
                                  {workoutAssignment.workout.description}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                      {day.meal && (
                        <div>
                          <p className="text-sm font-medium mb-2">Dieta:</p>
                          <div className="border-l-2 border-green-500 pl-3">
                            <p className="font-medium text-sm">{day.meal.planName}</p>
                          </div>
                        </div>
                      )}
                      {day.workouts.length === 0 && !day.meal && (
                        <p className="text-sm text-muted-foreground">Nenhum treino ou dieta configurado</p>
                      )}
                    </CardContent>
                  </Card>
                )
              })
            ) : (
              <p className="text-muted-foreground text-center py-8">
                Esta rotina foi gerada por IA. Crie uma nova rotina manualmente para ter controle total.
              </p>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Day Dialog */}
      <Dialog open={isEditDayDialogOpen} onOpenChange={setIsEditDayDialogOpen}>
        <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-2xl max-h-[85vh] overflow-y-auto overflow-x-hidden">
          <DialogHeader>
            <DialogTitle>
              Editar {daysOfWeek.find(d => d.key === editingDay?.dayOfWeek)?.label}
            </DialogTitle>
            <DialogDescription>
              Selecione os treinos e a dieta para este dia
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {/* Treinos */}
            <div>
              <Label className="mb-2 block">Treinos (múltipla escolha)</Label>
              <div className="space-y-2 max-h-48 overflow-y-auto border rounded-md p-3">
                {allWorkouts.length > 0 ? (
                  allWorkouts.map((workout) => (
                    <div key={workout.id} className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        id={`workout-${workout.id}`}
                        checked={selectedWorkoutsForDay.includes(workout.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedWorkoutsForDay([...selectedWorkoutsForDay, workout.id])
                          } else {
                            setSelectedWorkoutsForDay(selectedWorkoutsForDay.filter(id => id !== workout.id))
                          }
                        }}
                        className="rounded"
                      />
                      <label htmlFor={`workout-${workout.id}`} className="text-sm cursor-pointer">
                        {workout.name}
                      </label>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-muted-foreground">Nenhum treino disponível</p>
                )}
              </div>
            </div>

            {/* Dieta */}
            <div>
              <Label htmlFor="meal-select" className="mb-2 block">Dieta (escolha única)</Label>
              <Select value={selectedMealForDay} onValueChange={setSelectedMealForDay}>
                <SelectTrigger id="meal-select">
                  <SelectValue placeholder="Selecione uma dieta" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Nenhuma dieta</SelectItem>
                  {allMeals.map((meal) => (
                    <SelectItem key={meal.id} value={meal.id}>
                      {meal.planName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex gap-2 pt-4">
              <Button onClick={handleSaveDay} className="flex-1">
                Salvar Alterações
              </Button>
              <Button 
                onClick={() => setIsEditDayDialogOpen(false)} 
                variant="outline"
              >
                Cancelar
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Tem certeza?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação não pode ser desfeita. A rotina semanal será excluída permanentemente.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => routineToDelete && handleDeleteRoutine(routineToDelete)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
