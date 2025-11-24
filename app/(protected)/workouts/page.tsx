'use client'

import { useState, useEffect } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useToast } from '@/hooks/use-toast'
import { Dumbbell, Loader2, Plus, Calendar, Target, Sparkles, Play, Pencil, Trash2, PlusCircle, Copy } from 'lucide-react'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import AIGeneratorChat from '@/components/ai-chat-generator'
import { ManualWorkoutForm } from '@/components/manual-workout-form'
import { WorkoutTimer } from '@/components/workout-timer'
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
import { GripVertical } from 'lucide-react'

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
  completionCount?: number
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

export default function WorkoutsPage() {
  const { toast } = useToast()
  const router = useRouter()
  const searchParams = useSearchParams()
  const [workouts, setWorkouts] = useState<Workout[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [selectedWorkout, setSelectedWorkout] = useState<Workout | null>(null)
  const [selectedExercises, setSelectedExercises] = useState<Exercise[]>([])
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isChatOpen, setIsChatOpen] = useState(false)
  const [isManualFormOpen, setIsManualFormOpen] = useState(false)
  const [isTimerOpen, setIsTimerOpen] = useState(false)
  const [isEditMode, setIsEditMode] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [workoutToDelete, setWorkoutToDelete] = useState<string | null>(null)
  const [exerciseToDelete, setExerciseToDelete] = useState<string | null>(null)
  const [editedWorkout, setEditedWorkout] = useState<Workout | null>(null)
  const [editingExercise, setEditingExercise] = useState<Exercise | null>(null)
  const [isAddingExercise, setIsAddingExercise] = useState(false)
  const [preparationTime, setPreparationTime] = useState(10) // Default 10 segundos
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
    fetchWorkouts()
    fetchUserProfile()
  }, [])

  const fetchUserProfile = async () => {
    try {
      const res = await fetch('/api/user/profile')
      if (res.ok) {
        const data = await res.json()
        if (data.preparationTime) {
          setPreparationTime(data.preparationTime)
        }
      }
    } catch (error) {
      console.error('Error fetching user profile:', error)
    }
  }

  const fetchWorkouts = async () => {
    try {
      const res = await fetch('/api/workouts')
      if (res.ok) {
        const data = await res.json()
        setWorkouts(data)
      }
    } catch (error) {
      console.error('Error fetching workouts:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const fetchExercises = async (workoutId: string) => {
    try {
      const res = await fetch(`/api/exercises?workoutId=${workoutId}`)
      if (res.ok) {
        const data = await res.json()
        // Garantir que sempre retorna um array válido
        setSelectedExercises(Array.isArray(data) ? data : [])
      } else {
        console.warn('Failed to fetch exercises:', res.status)
        setSelectedExercises([])
      }
    } catch (error) {
      console.error('Error fetching exercises:', error)
      setSelectedExercises([])
    }
  }

  const generateWorkout = async (userRequest: string) => {
    const res = await fetch('/api/workouts/generate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ userRequest }),
    })

    if (res.ok) {
      const newWorkout = await res.json()
      await fetchWorkouts()
      toast({
        title: "Treino gerado! 💪",
        description: "Seu plano de treino personalizado foi criado com sucesso",
      })
    } else {
      const error = await res.json()
      throw new Error(error.error || 'Failed to generate workout')
    }
  }

  const handleEditWorkout = async () => {
    if (!editedWorkout) return

    try {
      const res = await fetch(`/api/workouts/${editedWorkout.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: editedWorkout.name,
          description: editedWorkout.description,
        }),
      })

      if (res.ok) {
        const updatedWorkout = await res.json()
        setWorkouts(workouts.map(w => w.id === updatedWorkout.id ? updatedWorkout : w))
        setSelectedWorkout(updatedWorkout)
        setIsEditMode(false)
        toast({
          title: "Treino atualizado! ✅",
          description: "As alterações foram salvas com sucesso",
        })
      } else {
        throw new Error('Failed to update workout')
      }
    } catch (error) {
      toast({
        title: "Erro ao atualizar",
        description: "Não foi possível salvar as alterações",
        variant: "destructive",
      })
    }
  }

  const handleDeleteWorkout = async (workoutId: string) => {
    try {
      const res = await fetch(`/api/workouts/${workoutId}`, {
        method: 'DELETE',
      })

      if (res.ok) {
        setWorkouts(workouts.filter(w => w.id !== workoutId))
        setIsDialogOpen(false)
        setIsDeleteDialogOpen(false)
        toast({
          title: "Treino excluído! 🗑️",
          description: "O treino foi removido com sucesso",
        })
      } else {
        throw new Error('Failed to delete workout')
      }
    } catch (error) {
      toast({
        title: "Erro ao excluir",
        description: "Não foi possível excluir o treino",
        variant: "destructive",
      })
    }
  }

  const handleDeleteExercise = async (exerciseId: string) => {
    try {
      const res = await fetch(`/api/exercises/${exerciseId}`, {
        method: 'DELETE',
      })

      if (res.ok) {
        setSelectedExercises(selectedExercises.filter(e => e.id !== exerciseId))
        setExerciseToDelete(null)
        toast({
          title: "Exercício excluído! 🗑️",
          description: "O exercício foi removido com sucesso",
        })
      } else {
        throw new Error('Failed to delete exercise')
      }
    } catch (error) {
      toast({
        title: "Erro ao excluir",
        description: "Não foi possível excluir o exercício",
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
        const newExercise = await res.json()
        
        // Converter o formato da API para o formato usado no frontend
        const formattedExercise: Exercise = {
          id: newExercise.id,
          name: newExercise.name,
          description: newExercise.description,
          rounds: newExercise.sets || 1,
          executionType: newExercise.duration ? 'time' : 'reps',
          executionValue: newExercise.duration || newExercise.reps || 0,
          restTime: newExercise.rest || 0,
          order: newExercise.order,
          imageUrl: newExercise.imageUrl,
        }

        setSelectedExercises([...selectedExercises, formattedExercise])
        toast({
          title: "Exercício duplicado! 📋",
          description: "O exercício foi copiado com sucesso",
        })
      } else {
        throw new Error('Failed to duplicate exercise')
      }
    } catch (error) {
      toast({
        title: "Erro ao duplicar",
        description: "Não foi possível duplicar o exercício",
        variant: "destructive",
      })
    }
  }

  // Função para incrementar o contador de conclusões do treino
  const handleWorkoutComplete = () => {
    if (selectedWorkout) {
      // Atualizar o contador no workout selecionado
      setSelectedWorkout({
        ...selectedWorkout,
        completionCount: (selectedWorkout.completionCount || 0) + 1
      })

      // Atualizar o contador na lista de workouts
      setWorkouts(workouts.map(w => 
        w.id === selectedWorkout.id 
          ? { ...w, completionCount: (w.completionCount || 0) + 1 }
          : w
      ))
    }
  }

  const handleUpdateExercise = async (exercise: Exercise) => {
    try {
      const res = await fetch(`/api/exercises/${exercise.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(exercise),
      })

      if (res.ok) {
        const updatedExercise = await res.json()
        setSelectedExercises(selectedExercises.map(e => e.id === updatedExercise.id ? updatedExercise : e))
        setEditingExercise(null)
        toast({
          title: "Exercício atualizado! ✅",
          description: "As alterações foram salvas com sucesso",
        })
      } else {
        throw new Error('Failed to update exercise')
      }
    } catch (error) {
      toast({
        title: "Erro ao atualizar",
        description: "Não foi possível salvar as alterações",
        variant: "destructive",
      })
    }
  }

  const handleAddExercise = async () => {
    if (!selectedWorkout || !newExercise.name) {
      toast({
        title: "Erro",
        description: "Nome do exercício é obrigatório",
        variant: "destructive",
      })
      return
    }

    try {
      const res = await fetch('/api/exercises', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          workoutId: selectedWorkout.id,
          name: newExercise.name,
          rounds: newExercise.rounds || 1,
          executionType: newExercise.executionType || 'time',
          executionValue: newExercise.executionValue || 30,
          restTime: newExercise.restTime || 10,
          order: selectedExercises.length,
        }),
      })

      if (res.ok) {
        const addedExercise = await res.json()
        setSelectedExercises([...selectedExercises, addedExercise])
        setIsAddingExercise(false)
        setNewExercise({
          name: '',
          rounds: 1,
          executionType: 'time',
          executionValue: 30,
          restTime: 10,
        })
        toast({
          title: "Exercício adicionado! ✅",
          description: "O novo exercício foi adicionado ao treino",
        })
      } else {
        throw new Error('Failed to add exercise')
      }
    } catch (error) {
      toast({
        title: "Erro ao adicionar",
        description: "Não foi possível adicionar o exercício",
        variant: "destructive",
      })
    }
  }

  const startEditMode = () => {
    setEditedWorkout(selectedWorkout)
    setIsEditMode(true)
  }

  const cancelEditMode = () => {
    setEditedWorkout(null)
    setIsEditMode(false)
  }

  const openWorkoutDialog = async (workout: Workout) => {
    try {
      setSelectedWorkout(workout)
      setSelectedExercises([]) // Limpar exercícios anteriores primeiro
      await fetchExercises(workout.id)
      setIsDialogOpen(true)
    } catch (error) {
      console.error('Error opening workout dialog:', error)
      toast({
        title: "Erro ao carregar treino",
        description: "Tente novamente",
        variant: "destructive",
      })
    }
  }

  // Handle workoutId from query parameter - auto-open workout when navigated from dashboard
  useEffect(() => {
    const workoutId = searchParams?.get('workoutId')
    if (workoutId && workouts.length > 0 && !selectedWorkout) {
      const workout = workouts.find(w => w.id === workoutId)
      if (workout) {
        openWorkoutDialog(workout)
      }
    }
  }, [searchParams, workouts])

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event

    if (!over || active.id === over.id) {
      return
    }

    const oldIndex = selectedExercises.findIndex((ex) => ex.id === active.id)
    const newIndex = selectedExercises.findIndex((ex) => ex.id === over.id)

    const newExercises = arrayMove(selectedExercises, oldIndex, newIndex)

    // Atualizar UI otimisticamente
    setSelectedExercises(newExercises)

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

      toast({
        title: "Ordem atualizada! ✅",
        description: "A ordem dos exercícios foi alterada",
      })
    } catch (error) {
      console.error('Error updating exercise order:', error)
      toast({
        title: "Erro",
        description: "Não foi possível atualizar a ordem",
        variant: "destructive",
      })
      // Reverter mudança em caso de erro
      setSelectedExercises(selectedExercises)
    }
  }

  const startWorkout = () => {
    if (selectedExercises.length === 0) {
      toast({
        title: "Aviso",
        description: "Este treino não possui exercícios",
        variant: "destructive",
      })
      return
    }
    setIsDialogOpen(false)
    setIsTimerOpen(true)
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
          <h1 className="text-3xl font-bold tracking-tight">Treinos</h1>
          <p className="text-muted-foreground mt-2">
            Crie e execute seus planos de treino personalizados
          </p>
        </div>
      </div>

      {/* Desktop - usar modais */}
      <div className="hidden md:flex flex-col sm:flex-row gap-2">
          <Button
            onClick={() => {
              // Só abre modal se for desktop (md+)
              if (window.innerWidth >= 768) setIsManualFormOpen(true)
            }}
            variant="outline"
            className="w-full sm:w-auto whitespace-nowrap"
          >
            <Plus className="mr-2 h-4 w-4" />
            Criar Treino Manualmente
          </Button>
          <Button onClick={() => setIsChatOpen(true)} className="w-full sm:w-auto whitespace-nowrap">
            <Sparkles className="mr-2 h-4 w-4" />
            Gerar Treino com IA
          </Button>
      </div>

      {/* Mobile - navegar para páginas */}
      <div className="flex md:hidden flex-col sm:flex-row gap-2">
          <Button
            onClick={() => router.push('/workouts/create?mode=manual')}
            variant="outline"
            className="w-full sm:w-auto whitespace-nowrap"
          >
            <Plus className="mr-2 h-4 w-4" />
            Criar Treino Manualmente
          </Button>
          <Button onClick={() => router.push('/workouts/create?mode=ai')} className="w-full sm:w-auto whitespace-nowrap">
            <Sparkles className="mr-2 h-4 w-4" />
            Gerar Treino com IA
          </Button>
      </div>

      {/* Manual Workout Form */}
      <ManualWorkoutForm
        open={isManualFormOpen}
        onOpenChange={setIsManualFormOpen}
        onSuccess={fetchWorkouts}
      />

      {/* AI Chat Generator */}
      <AIGeneratorChat
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        onSuccess={fetchWorkouts}
        title="Gerar Treino Personalizado"
        description="Descreva como é o treino que você gostaria. Por exemplo: 'Quero um treino de calistenia com foco em ganho de força para handstand push ups'"
        placeholder="Exemplo: Quero um treino HIIT de 30 minutos para queimar gordura..."
        icon={<Dumbbell className="w-5 h-5 text-primary" />}
      />

      {/* Workout Timer */}
      {selectedWorkout && (
        <WorkoutTimer
          open={isTimerOpen}
          onOpenChange={setIsTimerOpen}
          exercises={selectedExercises}
          workoutName={selectedWorkout.name}
          workoutId={selectedWorkout.id}
          preparationTime={preparationTime}
          onWorkoutComplete={handleWorkoutComplete}
        />
      )}

      {workouts.length === 0 ? (
        <Card className="text-center py-12">
          <CardContent>
            <Dumbbell className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
            <CardTitle className="mb-2">Nenhum treino encontrado</CardTitle>
            <CardDescription className="mb-6">
              Crie seu primeiro treino manualmente ou use a IA para gerar um plano personalizado
            </CardDescription>
            
            {/* Desktop - usar modais */}
            <div className="hidden md:flex flex-col sm:flex-row gap-2 justify-center">
              <Button onClick={() => setIsManualFormOpen(true)} variant="outline" className="w-full sm:w-auto">
                <Plus className="mr-2 h-4 w-4" />
                Criar Manualmente
              </Button>
              <Button onClick={() => setIsChatOpen(true)} className="w-full sm:w-auto">
                <Sparkles className="mr-2 h-4 w-4" />
                Gerar com IA
              </Button>
            </div>
            
            {/* Mobile - navegar para páginas */}
            <div className="flex md:hidden flex-col sm:flex-row gap-2 justify-center">
              <Button onClick={() => router.push('/workouts/create?mode=manual')} variant="outline" className="w-full sm:w-auto">
                <Plus className="mr-2 h-4 w-4" />
                Criar Manualmente
              </Button>
              <Button onClick={() => router.push('/workouts/create?mode=ai')} className="w-full sm:w-auto">
                <Sparkles className="mr-2 h-4 w-4" />
                Gerar com IA
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {workouts.map((workout) => (
            <Card key={workout.id} className="hover:border-primary transition-colors">
              {/* Desktop - mantém o comportamento atual */}
              <div className="hidden md:block cursor-pointer" onClick={() => openWorkoutDialog(workout)}>
                <CardHeader>
                  <div className="flex items-start justify-between mb-2">
                    <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                      <Dumbbell className="w-6 h-6 text-primary" />
                    </div>
                    <Calendar className="w-4 h-4 text-muted-foreground" />
                  </div>
                  <CardTitle>{workout.name}</CardTitle>
                  <CardDescription>{workout.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground">
                      Criado em {new Date(workout.createdAt).toLocaleDateString('pt-BR')}
                    </p>
                    {workout.completionCount !== undefined && (
                      <p className="text-xs font-medium text-primary">
                        {workout.completionCount === 0 
                          ? 'Ainda não realizado'
                          : workout.completionCount === 1
                          ? 'Realizado 1 vez no total'
                          : `Realizado ${workout.completionCount} vezes no total`
                        }
                      </p>
                    )}
                  </div>
                </CardContent>
              </div>
              
              {/* Mobile - card compacto com botões inline */}
              <div className="md:hidden">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">{workout.name}</CardTitle>
                  <CardDescription className="text-sm line-clamp-2">{workout.description}</CardDescription>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs text-muted-foreground flex-1">
                      {workout.completionCount !== undefined && (
                        <p className="font-medium text-primary">
                          {workout.completionCount === 0 
                            ? 'Não realizado'
                            : `${workout.completionCount}x`
                          }
                        </p>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="default"
                        className="h-8 w-8 p-0"
                        onClick={(e) => {
                          e.stopPropagation()
                          router.push(`/workouts/${workout.id}/execute`)
                        }}
                      >
                        <Play className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 w-8 p-0"
                        onClick={(e) => {
                          e.stopPropagation()
                          router.push(`/workouts/${workout.id}/edit`)
                        }}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 w-8 p-0"
                        onClick={(e) => {
                          e.stopPropagation()
                          setWorkoutToDelete(workout.id)
                          setIsDeleteDialogOpen(true)
                        }}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Workout Details Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={(open) => {
        setIsDialogOpen(open)
        if (!open) {
          setIsEditMode(false)
          setEditedWorkout(null)
          setEditingExercise(null)
          setIsAddingExercise(false)
        }
      }}>
        <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-4xl max-h-[90vh] overflow-y-auto overflow-x-hidden">
          <DialogHeader>
            {isEditMode && editedWorkout ? (
              <div className="space-y-3">
                <div>
                  <Label htmlFor="workout-name">Nome do Treino</Label>
                  <Input 
                    id="workout-name"
                    value={editedWorkout.name}
                    onChange={(e) => setEditedWorkout({...editedWorkout, name: e.target.value})}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="workout-description">Descrição</Label>
                  <Textarea 
                    id="workout-description"
                    value={editedWorkout.description || ''}
                    onChange={(e) => setEditedWorkout({...editedWorkout, description: e.target.value})}
                    className="mt-1"
                    rows={3}
                  />
                </div>
              </div>
            ) : (
              <>
                <DialogTitle>{selectedWorkout?.name}</DialogTitle>
                <DialogDescription>
                  {selectedWorkout?.description}
                  {selectedWorkout?.completionCount !== undefined && (
                    <span className="block mt-2 text-primary font-medium">
                      {selectedWorkout.completionCount === 0 
                        ? 'Ainda não realizado'
                        : selectedWorkout.completionCount === 1
                        ? 'Realizado 1 vez no total'
                        : `Realizado ${selectedWorkout.completionCount} vezes no total`
                      }
                    </span>
                  )}
                </DialogDescription>
              </>
            )}
          </DialogHeader>
          
          {/* Action Buttons */}
          {selectedWorkout && !isEditMode && (
            <div className="flex gap-2 pt-2">
              <Button 
                size="lg" 
                className="flex-1"
                onClick={startWorkout}
              >
                <Play className="mr-2 h-5 w-5" />
                Iniciar Treino
              </Button>
              <Button 
                size="lg" 
                variant="outline"
                onClick={startEditMode}
              >
                <Pencil className="h-5 w-5" />
              </Button>
              <Button 
                size="lg" 
                variant="outline"
                onClick={() => {
                  setWorkoutToDelete(selectedWorkout.id)
                  setIsDeleteDialogOpen(true)
                }}
              >
                <Trash2 className="h-5 w-5 text-destructive" />
              </Button>
            </div>
          )}

          {isEditMode && editedWorkout && (
            <div className="flex gap-2 pt-2">
              <Button 
                size="lg" 
                className="flex-1"
                onClick={handleEditWorkout}
              >
                Salvar Alterações
              </Button>
              <Button 
                size="lg" 
                variant="outline"
                onClick={cancelEditMode}
              >
                Cancelar
              </Button>
            </div>
          )}

          {/* Exercises List */}
          <div className="space-y-4 mt-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Exercícios</h3>
              <Button size="sm" onClick={() => setIsAddingExercise(true)} variant="outline">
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

            {selectedExercises.length === 0 ? (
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
                  items={selectedExercises.map(ex => ex.id)}
                  strategy={verticalListSortingStrategy}
                >
                  <div className="space-y-3">
                    {selectedExercises.map((exercise) => (
                      <SortableExerciseItem
                        key={exercise.id}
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
                    ))}
                  </div>
                </SortableContext>
              </DndContext>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Workout Dialog */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Tem certeza?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação não pode ser desfeita. O treino será excluído permanentemente.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => workoutToDelete && handleDeleteWorkout(workoutToDelete)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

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