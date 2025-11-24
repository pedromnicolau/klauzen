
'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ArrowLeft, Loader2, PlusCircle, Trash2, Pencil, GripVertical, Copy } from 'lucide-react'
import { useToast } from '@/hooks/use-toast'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog'
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core'
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'

type Exercise = {
  id: string
  name: string
  rounds: number
  executionType: 'time' | 'reps'
  executionValue: number
  restTime: number
  order: number
  imageUrl?: string
  description?: string
}

type Workout = {
  id: string
  name: string
  description: string
  createdAt: string
}

// Componente para exercício sortable (drag-and-drop)
function SortableExerciseItem({ 
  exercise, 
  isEditing, 
  editingExercise,
  onEdit, 
  onSave, 
  onCancel, 
  onDelete,
  onDuplicate,
  onUpdateField 
}: { 
  exercise: Exercise
  isEditing: boolean
  editingExercise: Exercise | null
  onEdit: () => void
  onSave: () => void
  onCancel: () => void
  onDelete: () => void
  onDuplicate: () => void
  onUpdateField: (field: string, value: any) => void
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: exercise.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  }

  return (
    <div ref={setNodeRef} style={style}>
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2 flex-1">
              {!isEditing && (
                <button
                  className="cursor-grab active:cursor-grabbing touch-none p-1 hover:bg-muted rounded"
                  {...attributes}
                  {...listeners}
                >
                  <GripVertical className="h-5 w-5 text-muted-foreground" />
                </button>
              )}
              <div className="flex-1">
                {isEditing ? (
                  <Input
                    value={editingExercise?.name}
                    onChange={(e) => onUpdateField('name', e.target.value)}
                  />
                ) : (
                  <CardTitle className="text-lg">{exercise.name}</CardTitle>
                )}
              </div>
            </div>
            <div className="flex gap-2">
              {isEditing ? (
                <>
                  <Button size="sm" onClick={onSave}>
                    Salvar
                  </Button>
                  <Button size="sm" variant="outline" onClick={onCancel}>
                    Cancelar
                  </Button>
                </>
              ) : (
                <>
                  <Button size="sm" variant="ghost" onClick={onEdit}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button size="sm" variant="ghost" onClick={onDuplicate}>
                    <Copy className="h-4 w-4" />
                  </Button>
                  <Button size="sm" variant="ghost" onClick={onDelete}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isEditing ? (
            <div className="space-y-4">
              <div>
                <Label>Descrição (Como Executar)</Label>
                <Textarea
                  placeholder="Ex: Deite-se de bruços, apoie as mãos no chão na largura dos ombros..."
                  value={editingExercise?.description || ''}
                  onChange={(e) => onUpdateField('description', e.target.value)}
                  rows={3}
                  className="resize-none"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs">Rounds</Label>
                  <Input
                    type="number"
                    value={editingExercise?.rounds}
                    onChange={(e) => onUpdateField('rounds', parseInt(e.target.value))}
                  />
                </div>
                <div>
                  <Label className="text-xs">Tipo</Label>
                  <Select
                    value={editingExercise?.executionType}
                    onValueChange={(value: 'time' | 'reps') => onUpdateField('executionType', value)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="time">Tempo</SelectItem>
                      <SelectItem value="reps">Repetições</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-xs">{editingExercise?.executionType === 'time' ? 'Tempo (s)' : 'Repetições'}</Label>
                  <Input
                    type="number"
                    value={editingExercise?.executionValue}
                    onChange={(e) => onUpdateField('executionValue', parseInt(e.target.value))}
                  />
                </div>
                <div>
                  <Label className="text-xs">Descanso (s)</Label>
                  <Input
                    type="number"
                    value={editingExercise?.restTime}
                    onChange={(e) => onUpdateField('restTime', parseInt(e.target.value))}
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Descrição do exercício */}
              {exercise.description && (
                <div className="p-3 bg-muted/50 rounded-lg">
                  <h4 className="text-sm font-semibold mb-1.5">Como executar:</h4>
                  <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
                    {exercise.description}
                  </p>
                </div>
              )}
              
              {/* Informações do exercício */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
                <div className="flex flex-col">
                  <span className="text-xs text-muted-foreground">Rounds</span>
                  <span className="font-medium">{exercise.rounds}</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-xs text-muted-foreground">Tipo</span>
                  <span className="font-medium">{exercise.executionType === 'time' ? 'Tempo' : 'Reps'}</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-xs text-muted-foreground">
                    {exercise.executionType === 'time' ? 'Duração' : 'Repetições'}
                  </span>
                  <span className="font-medium">{exercise.executionValue}{exercise.executionType === 'time' ? 's' : ''}</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-xs text-muted-foreground">Descanso</span>
                  <span className="font-medium">{exercise.restTime}s</span>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export default function EditWorkoutPage() {
  const router = useRouter()
  const params = useParams()
  const { toast } = useToast()
  const workoutId = params.id as string

  const [workout, setWorkout] = useState<Workout | null>(null)
  const [exercises, setExercises] = useState<Exercise[]>([])
  const [restBetweenExercises, setRestBetweenExercises] = useState<number[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [editingExercise, setEditingExercise] = useState<Exercise | null>(null)
  const [exerciseToDelete, setExerciseToDelete] = useState<string | null>(null)
  const [isAddingExercise, setIsAddingExercise] = useState(false)
  const [newExercise, setNewExercise] = useState<Partial<Exercise>>({
    name: '',
    rounds: 1,
    executionType: 'time',
    executionValue: 30,
    restTime: 10,
  })

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

  useEffect(() => {
    fetchWorkoutData()
  }, [workoutId])

  const fetchWorkoutData = async () => {
    try {
      setIsLoading(true)
      const [workoutRes, exercisesRes] = await Promise.all([
        fetch(`/api/workouts/${workoutId}`),
        fetch(`/api/exercises?workoutId=${workoutId}`)
      ])

      if (workoutRes.ok && exercisesRes.ok) {
        const workoutData = await workoutRes.json()
        const exercisesData = await exercisesRes.json()
        setWorkout(workoutData)
        setExercises(Array.isArray(exercisesData) ? exercisesData.sort((a: Exercise, b: Exercise) => a.order - b.order) : [])
        
        // Carregar descanso entre exercícios
        try {
          // A API já retorna como array, então não precisa fazer parse se já for array
          let restBetween = workoutData.restBetweenExercises || []
          
          // Se for string, fazer parse
          if (typeof restBetween === 'string') {
            restBetween = JSON.parse(restBetween)
          }
          
          console.log('Loaded restBetweenExercises:', restBetween)
          setRestBetweenExercises(Array.isArray(restBetween) ? restBetween : [])
        } catch (e) {
          console.error('Error parsing restBetweenExercises:', e)
          setRestBetweenExercises([])
        }
      } else {
        toast({
          title: "Erro",
          description: "Não foi possível carregar o treino",
          variant: "destructive",
        })
        router.push('/workouts')
      }
    } catch (error) {
      console.error('Error fetching workout:', error)
      toast({
        title: "Erro",
        description: "Erro ao carregar o treino",
        variant: "destructive",
      })
      router.push('/workouts')
    } finally {
      setIsLoading(false)
    }
  }

  const handleSaveWorkout = async () => {
    if (!workout) return

    try {
      setIsSaving(true)
      
      // Filtrar valores undefined do array de descansos e garantir que são números válidos
      const filteredRestBetweenExercises = restBetweenExercises
        .map((rest, index) => (rest !== undefined && rest !== null && !isNaN(rest) ? rest : null))
        .slice(0, exercises.length - 1) // Só precisa de n-1 descansos para n exercícios
      
      console.log('Saving workout with restBetweenExercises:', {
        original: restBetweenExercises,
        filtered: filteredRestBetweenExercises,
        exercisesCount: exercises.length
      })
      
      const res = await fetch(`/api/workouts/${workoutId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: workout.name,
          description: workout.description,
          exercises: [], // Mantém compatibilidade
          restBetweenExercises: filteredRestBetweenExercises, // Enviar como array, não como string
        }),
      })

      if (res.ok) {
        toast({
          title: "Sucesso!",
          description: "Treino atualizado com sucesso",
        })
        router.push('/workouts')
      } else {
        throw new Error('Erro ao salvar')
      }
    } catch (error) {
      toast({
        title: "Erro",
        description: "Não foi possível salvar o treino",
        variant: "destructive",
      })
    } finally {
      setIsSaving(false)
    }
  }

  const handleUpdateExercise = async (exercise: Exercise) => {
    try {
      const res = await fetch(`/api/exercises/${exercise.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: exercise.name,
          description: exercise.description,
          rounds: exercise.rounds,
          executionType: exercise.executionType,
          executionValue: exercise.executionValue,
          restTime: exercise.restTime,
        }),
      })

      if (res.ok) {
        const updatedExercise = await res.json()
        setExercises(exercises.map(ex => ex.id === updatedExercise.id ? updatedExercise : ex))
        setEditingExercise(null)
        toast({
          title: "Sucesso!",
          description: "Exercício atualizado",
        })
      }
    } catch (error) {
      toast({
        title: "Erro",
        description: "Não foi possível atualizar o exercício",
        variant: "destructive",
      })
    }
  }

  const addRestBetweenExercises = (afterIndex: number) => {
    const newRest = [...restBetweenExercises]
    // Adicionar um descanso de 30 segundos no índice especificado
    newRest[afterIndex] = 30
    console.log('Added rest at index:', afterIndex, 'new array:', newRest)
    setRestBetweenExercises(newRest)
  }

  const removeRestBetweenExercises = (index: number) => {
    const newRest = [...restBetweenExercises]
    // Remover o descanso do índice especificado usando null
    newRest[index] = null as any
    console.log('Removed rest at index:', index, 'new array:', newRest)
    setRestBetweenExercises(newRest)
  }

  const updateRestBetweenExercises = (index: number, value: number) => {
    const newRest = [...restBetweenExercises]
    newRest[index] = value
    console.log('Updated rest at index:', index, 'value:', value, 'new array:', newRest)
    setRestBetweenExercises(newRest)
  }

  const handleDeleteExercise = async (exerciseId: string) => {
    try {
      const res = await fetch(`/api/exercises/${exerciseId}`, {
        method: 'DELETE',
      })

      if (res.ok) {
        setExercises(exercises.filter(ex => ex.id !== exerciseId))
        setExerciseToDelete(null)
        toast({
          title: "Sucesso!",
          description: "Exercício removido",
        })
      }
    } catch (error) {
      toast({
        title: "Erro",
        description: "Não foi possível remover o exercício",
        variant: "destructive",
      })
    }
  }

  const handleDuplicateExercise = async (exerciseId: string) => {
    try {
      const res = await fetch(`/api/exercises/${exerciseId}/duplicate`, {
        method: 'POST',
      })

      if (res.ok) {
        const duplicatedExercise = await res.json()
        setExercises([...exercises, duplicatedExercise])
        toast({
          title: "Sucesso!",
          description: "Exercício duplicado",
        })
      }
    } catch (error) {
      toast({
        title: "Erro",
        description: "Não foi possível duplicar o exercício",
        variant: "destructive",
      })
    }
  }

  const handleAddExercise = async () => {
    if (!newExercise.name || !workout) {
      toast({
        title: "Atenção",
        description: "Preencha o nome do exercício",
        variant: "destructive",
      })
      return
    }

    try {
      const res = await fetch('/api/exercises', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...newExercise,
          workoutId: workout.id,
          order: exercises.length,
        }),
      })

      if (res.ok) {
        const createdExercise = await res.json()
        setExercises([...exercises, createdExercise])
        setIsAddingExercise(false)
        setNewExercise({
          name: '',
          rounds: 1,
          executionType: 'time',
          executionValue: 30,
          restTime: 10,
        })
        toast({
          title: "Sucesso!",
          description: "Exercício adicionado",
        })
      }
    } catch (error) {
      toast({
        title: "Erro",
        description: "Não foi possível adicionar o exercício",
        variant: "destructive",
      })
    }
  }

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event

    if (over && active.id !== over.id) {
      const oldIndex = exercises.findIndex((ex) => ex.id === active.id)
      const newIndex = exercises.findIndex((ex) => ex.id === over.id)

      const newExercises = arrayMove(exercises, oldIndex, newIndex)
      setExercises(newExercises)

      // Atualizar ordem no backend
      try {
        await Promise.all(
          newExercises.map((exercise, index) =>
            fetch(`/api/exercises/${exercise.id}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ order: index }),
            })
          )
        )
      } catch (error) {
        toast({
          title: "Erro",
          description: "Erro ao reordenar exercícios",
          variant: "destructive",
        })
        // Reverter mudança em caso de erro
        setExercises(exercises)
      }
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    )
  }

  if (!workout) {
    return null
  }

  return (
    <div className="container mx-auto px-4 py-6 max-w-4xl pb-24">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6 sticky top-0 bg-background z-10 pb-4 border-b">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => router.back()}
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Voltar
        </Button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold">Editar Treino</h1>
        </div>
        <Button
          onClick={handleSaveWorkout}
          disabled={isSaving}
        >
          {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
          Salvar
        </Button>
      </div>

      {/* Workout Info */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Informações do Treino</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="workout-name">Nome do Treino</Label>
            <Input 
              id="workout-name"
              value={workout.name}
              onChange={(e) => setWorkout({...workout, name: e.target.value})}
              className="mt-1"
            />
          </div>
          <div>
            <Label htmlFor="workout-description">Descrição</Label>
            <Textarea 
              id="workout-description"
              value={workout.description || ''}
              onChange={(e) => setWorkout({...workout, description: e.target.value})}
              className="mt-1"
              rows={3}
            />
          </div>
        </CardContent>
      </Card>

      {/* Exercises */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold">Exercícios</h2>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setIsAddingExercise(true)}
          >
            <PlusCircle className="h-4 w-4 mr-2" />
            Adicionar Exercício
          </Button>
        </div>

        {/* Add Exercise Form */}
        {isAddingExercise && (
          <Card className="p-4 bg-muted/50">
            <div className="space-y-4">
              <div>
                <Label className="text-xs">Nome do Exercício</Label>
                <Input
                  placeholder="Ex: Flexão de braço"
                  value={newExercise.name}
                  onChange={(e) => setNewExercise({...newExercise, name: e.target.value})}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs">Rounds</Label>
                  <Input
                    type="number"
                    min="1"
                    value={newExercise.rounds}
                    onChange={(e) => setNewExercise({...newExercise, rounds: parseInt(e.target.value)})}
                  />
                </div>
                <div>
                  <Label className="text-xs">Tipo</Label>
                  <Select
                    value={newExercise.executionType}
                    onValueChange={(value: 'time' | 'reps') => setNewExercise({...newExercise, executionType: value})}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="time">Tempo (segundos)</SelectItem>
                      <SelectItem value="reps">Repetições</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-xs">{newExercise.executionType === 'time' ? 'Tempo (s)' : 'Repetições'}</Label>
                  <Input
                    type="number"
                    min="1"
                    value={newExercise.executionValue}
                    onChange={(e) => setNewExercise({...newExercise, executionValue: parseInt(e.target.value)})}
                  />
                </div>
                <div>
                  <Label className="text-xs">Descanso (s)</Label>
                  <Input
                    type="number"
                    min="0"
                    value={newExercise.restTime}
                    onChange={(e) => setNewExercise({...newExercise, restTime: parseInt(e.target.value)})}
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <Button onClick={handleAddExercise} className="flex-1">
                  Adicionar
                </Button>
                <Button onClick={() => {
                  setIsAddingExercise(false)
                  setNewExercise({
                    name: '',
                    rounds: 1,
                    executionType: 'time',
                    executionValue: 30,
                    restTime: 10,
                  })
                }} variant="outline">
                  Cancelar
                </Button>
              </div>
            </div>
          </Card>
        )}

        {exercises.length === 0 ? (
          <Card className="p-6 text-center">
            <p className="text-muted-foreground">Nenhum exercício adicionado ainda</p>
          </Card>
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={exercises.map(ex => ex.id)}
              strategy={verticalListSortingStrategy}
            >
              <div className="space-y-3">
                {exercises.map((exercise, index) => (
                  <div key={exercise.id}>
                    <SortableExerciseItem
                      exercise={exercise}
                      isEditing={editingExercise?.id === exercise.id}
                      editingExercise={editingExercise}
                      onEdit={() => setEditingExercise(exercise)}
                      onSave={() => handleUpdateExercise(editingExercise!)}
                      onCancel={() => setEditingExercise(null)}
                      onDelete={() => setExerciseToDelete(exercise.id)}
                      onDuplicate={() => handleDuplicateExercise(exercise.id)}
                      onUpdateField={(field, value) => 
                        setEditingExercise({...editingExercise!, [field]: value})
                      }
                    />
                    
                    {/* Descanso entre exercícios */}
                    {index < exercises.length - 1 && (
                      <div className="flex items-center justify-center my-3">
                        {(restBetweenExercises[index] !== undefined && restBetweenExercises[index] !== null) ? (
                          <div className="flex items-center gap-3 p-3 border-2 border-dashed border-blue-500/30 rounded-lg bg-blue-500/5 w-full">
                            <div className="flex-1">
                              <Label className="text-sm text-blue-600 dark:text-blue-400 font-medium">
                                ⏸️ Descanso entre exercícios
                              </Label>
                              <div className="flex items-center gap-2 mt-2">
                                <Input
                                  type="number"
                                  min="0"
                                  value={restBetweenExercises[index] || 0}
                                  onChange={(e) => updateRestBetweenExercises(index, parseInt(e.target.value) || 0)}
                                  className="w-24"
                                />
                                <span className="text-sm text-muted-foreground">segundos</span>
                              </div>
                            </div>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => removeRestBetweenExercises(index)}
                              className="text-destructive shrink-0"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        ) : (
                          <Button
                            type="button"
                            onClick={() => addRestBetweenExercises(index)}
                            variant="outline"
                            size="sm"
                            className="border-dashed w-full max-w-md"
                          >
                            <PlusCircle className="h-4 w-4 mr-2" />
                            Adicionar Descanso entre Exercícios
                          </Button>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </SortableContext>
          </DndContext>
        )}
      </div>

      {/* Delete Exercise Dialog */}
      <AlertDialog open={!!exerciseToDelete} onOpenChange={(open) => !open && setExerciseToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir exercício?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação não pode ser desfeita. O exercício será removido do treino.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => exerciseToDelete && handleDeleteExercise(exerciseToDelete)}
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
