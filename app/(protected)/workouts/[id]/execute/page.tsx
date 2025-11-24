
'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { ArrowLeft, Loader2 } from 'lucide-react'
import { useToast } from '@/hooks/use-toast'
import { WorkoutTimer } from '@/components/workout-timer'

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
  restBetweenExercises?: number[]
  createdAt: string
}

export default function ExecuteWorkoutPage() {
  const router = useRouter()
  const params = useParams()
  const { toast } = useToast()
  const workoutId = params.id as string

  const [workout, setWorkout] = useState<Workout | null>(null)
  const [exercises, setExercises] = useState<Exercise[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [preparationTime, setPreparationTime] = useState(10)
  const [restBetweenExercises, setRestBetweenExercises] = useState<number[]>([])

  useEffect(() => {
    fetchWorkoutData()
    fetchUserProfile()
  }, [workoutId])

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
        setRestBetweenExercises(workoutData.restBetweenExercises || [])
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

  const handleWorkoutComplete = () => {
    toast({
      title: "Parabéns! 🎉",
      description: "Treino concluído com sucesso!",
    })
    router.push('/workouts')
  }

  const handleBack = () => {
    router.push('/workouts')
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    )
  }

  if (!workout || exercises.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen px-4">
        <h2 className="text-xl font-semibold mb-2">Treino não disponível</h2>
        <p className="text-muted-foreground mb-4">Este treino não possui exercícios</p>
        <Button onClick={() => router.push('/workouts')}>
          Voltar aos Treinos
        </Button>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background" data-workout-execution="true">
      {/* Workout Timer em tela completa - sem modal */}
      <WorkoutTimer
        open={true}
        onOpenChange={(open) => {
          if (!open) {
            handleBack()
          }
        }}
        exercises={exercises}
        workoutName={workout.name}
        workoutId={workout.id}
        preparationTime={preparationTime}
        restBetweenExercises={restBetweenExercises}
        onWorkoutComplete={handleWorkoutComplete}
        useDialog={false}
      />
    </div>
  )
}
