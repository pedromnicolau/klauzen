'use client'

import { useState, useEffect } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useToast } from '@/hooks/use-toast'
import { Plus, Trash2, Loader2, Dumbbell, Apple } from 'lucide-react'
import { Textarea } from '@/components/ui/textarea'

type Workout = {
  id: string
  name: string
  description?: string
}

type MealPlan = {
  id: string
  planName: string
}

type DayData = {
  workoutIds: string[]
  mealId?: string
}

type RoutineData = {
  monday: DayData
  tuesday: DayData
  wednesday: DayData
  thursday: DayData
  friday: DayData
  saturday: DayData
  sunday: DayData
}

type ManualRoutineFormProps = {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
}

const daysOfWeek = [
  { key: 'monday' as const, label: 'Segunda-feira' },
  { key: 'tuesday' as const, label: 'Terça-feira' },
  { key: 'wednesday' as const, label: 'Quarta-feira' },
  { key: 'thursday' as const, label: 'Quinta-feira' },
  { key: 'friday' as const, label: 'Sexta-feira' },
  { key: 'saturday' as const, label: 'Sábado' },
  { key: 'sunday' as const, label: 'Domingo' },
]

export default function ManualRoutineForm({ isOpen, onClose, onSuccess }: ManualRoutineFormProps) {
  const { toast } = useToast()
  const [isLoading, setIsLoading] = useState(false)
  const [routineName, setRoutineName] = useState('')
  const [routineDescription, setRoutineDescription] = useState('')
  const [workouts, setWorkouts] = useState<Workout[]>([])
  const [meals, setMeals] = useState<MealPlan[]>([])
  const [routineData, setRoutineData] = useState<RoutineData>({
    monday: { workoutIds: [] },
    tuesday: { workoutIds: [] },
    wednesday: { workoutIds: [] },
    thursday: { workoutIds: [] },
    friday: { workoutIds: [] },
    saturday: { workoutIds: [] },
    sunday: { workoutIds: [] },
  })

  useEffect(() => {
    if (isOpen) {
      fetchWorkouts()
      fetchMeals()
    }
  }, [isOpen])

  const fetchWorkouts = async () => {
    try {
      const res = await fetch('/api/workouts')
      if (res.ok) {
        const data = await res.json()
        setWorkouts(data)
      }
    } catch (error) {
      console.error('Error fetching workouts:', error)
    }
  }

  const fetchMeals = async () => {
    try {
      const res = await fetch('/api/meals')
      if (res.ok) {
        const data = await res.json()
        setMeals(data)
      }
    } catch (error) {
      console.error('Error fetching meals:', error)
    }
  }

  const addWorkoutToDay = (day: keyof RoutineData) => {
    setRoutineData({
      ...routineData,
      [day]: {
        ...routineData[day],
        workoutIds: [...routineData[day].workoutIds, ''],
      },
    })
  }

  const removeWorkoutFromDay = (day: keyof RoutineData, index: number) => {
    const newWorkoutIds = routineData[day].workoutIds.filter((_, i) => i !== index)
    setRoutineData({
      ...routineData,
      [day]: {
        ...routineData[day],
        workoutIds: newWorkoutIds,
      },
    })
  }

  const updateWorkoutInDay = (day: keyof RoutineData, index: number, workoutId: string) => {
    const newWorkoutIds = [...routineData[day].workoutIds]
    newWorkoutIds[index] = workoutId
    setRoutineData({
      ...routineData,
      [day]: {
        ...routineData[day],
        workoutIds: newWorkoutIds,
      },
    })
  }

  const updateMealInDay = (day: keyof RoutineData, mealId: string) => {
    setRoutineData({
      ...routineData,
      [day]: {
        ...routineData[day],
        mealId: mealId || undefined,
      },
    })
  }

  const handleSubmit = async () => {
    if (!routineName.trim()) {
      toast({
        title: "Erro",
        description: "Digite um nome para a rotina",
        variant: "destructive",
      })
      return
    }

    setIsLoading(true)

    try {
      // Criar a rotina base (com schedule JSON vazio para compatibilidade)
      const routineResponse = await fetch('/api/weekly-routines', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: routineName,
          description: routineDescription,
          schedule: {}, // Compatibilidade
        }),
      })

      if (!routineResponse.ok) throw new Error('Failed to create routine')

      const routine = await routineResponse.json()

      // Criar dias e atribuições
      for (const { key } of daysOfWeek) {
        const dayData = routineData[key]
        if (dayData.workoutIds.length > 0 || dayData.mealId) {
          await fetch(`/api/weekly-routines/${routine.id}/days`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              dayOfWeek: key,
              workoutIds: dayData.workoutIds.filter(id => id),
              mealId: dayData.mealId,
            }),
          })
        }
      }

      toast({
        title: "Rotina criada! 📅",
        description: "Seu planejamento semanal foi criado com sucesso",
      })

      // Resetar form
      setRoutineName('')
      setRoutineDescription('')
      setRoutineData({
        monday: { workoutIds: [] },
        tuesday: { workoutIds: [] },
        wednesday: { workoutIds: [] },
        thursday: { workoutIds: [] },
        friday: { workoutIds: [] },
        saturday: { workoutIds: [] },
        sunday: { workoutIds: [] },
      })
      onSuccess()
      onClose()
    } catch (error) {
      console.error('Error creating routine:', error)
      toast({
        title: "Erro ao criar rotina",
        description: "Não foi possível criar o planejamento semanal",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-5xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Criar Rotina Semanal Manualmente</DialogTitle>
          <DialogDescription>
            Organize seus treinos e dietas para cada dia da semana
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          <div>
            <Label htmlFor="routine-name">Nome da Rotina *</Label>
            <Input
              id="routine-name"
              value={routineName}
              onChange={(e) => setRoutineName(e.target.value)}
              placeholder="Ex: Rotina de Hipertrofia - 5x por semana"
              className="mt-1"
            />
          </div>

          <div>
            <Label htmlFor="routine-description">Descrição</Label>
            <Textarea
              id="routine-description"
              value={routineDescription}
              onChange={(e) => setRoutineDescription(e.target.value)}
              placeholder="Descreva o objetivo desta rotina..."
              className="mt-1"
              rows={2}
            />
          </div>

          {/* Dias da Semana */}
          <div className="space-y-4">
            <Label className="text-base">Planejamento Semanal</Label>

            {daysOfWeek.map(({ key, label }) => (
              <Card key={key} className="border-2">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">{label}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Treinos */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label className="text-sm flex items-center gap-2">
                        <Dumbbell className="w-4 h-4" />
                        Treinos
                      </Label>
                      <Button
                        onClick={() => addWorkoutToDay(key)}
                        size="sm"
                        variant="outline"
                      >
                        <Plus className="mr-1 h-3 w-3" />
                        Adicionar Treino
                      </Button>
                    </div>

                    {routineData[key].workoutIds.length === 0 ? (
                      <p className="text-xs text-muted-foreground pl-6">Nenhum treino adicionado</p>
                    ) : (
                      routineData[key].workoutIds.map((workoutId, index) => (
                        <div key={index} className="flex gap-2 items-center pl-6">
                          <Select
                            value={workoutId}
                            onValueChange={(value) => updateWorkoutInDay(key, index, value)}
                          >
                            <SelectTrigger className="flex-1">
                              <SelectValue placeholder="Selecione um treino" />
                            </SelectTrigger>
                            <SelectContent>
                              {workouts.map((workout) => (
                                <SelectItem key={workout.id} value={workout.id}>
                                  {workout.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <Button
                            onClick={() => removeWorkoutFromDay(key, index)}
                            size="sm"
                            variant="ghost"
                            className="text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Dieta */}
                  <div className="space-y-2">
                    <Label className="text-sm flex items-center gap-2">
                      <Apple className="w-4 h-4" />
                      Dieta
                    </Label>
                    <div className="pl-6">
                      <Select
                        value={routineData[key].mealId || "none"}
                        onValueChange={(value) => updateMealInDay(key, value === "none" ? '' : value)}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione uma dieta (opcional)" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">Nenhuma dieta</SelectItem>
                          {meals.map((meal) => (
                            <SelectItem key={meal.id} value={meal.id}>
                              {meal.planName}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="flex gap-3 pt-4">
            <Button onClick={handleSubmit} className="flex-1" disabled={isLoading}>
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Criando...
                </>
              ) : (
                'Criar Rotina'
              )}
            </Button>
            <Button onClick={onClose} variant="outline" disabled={isLoading}>
              Cancelar
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
