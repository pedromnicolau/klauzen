
'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { useToast } from '@/hooks/use-toast'
import { TrendingUp, Loader2, Plus, Calendar, CheckCircle, XCircle } from 'lucide-react'

type ProgressEntry = {
  id: string
  date: string
  weight: number
  measurements: {
    waist?: number
    chest?: number
    arm?: number
    leg?: number
  }
  workoutCompleted: boolean
  notes: string | null
}

export default function ProgressPage() {
  const { toast } = useToast()
  const [progressEntries, setProgressEntries] = useState<ProgressEntry[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  
  const [formData, setFormData] = useState({
    weight: '',
    waist: '',
    chest: '',
    arm: '',
    leg: '',
    workoutCompleted: false,
    notes: '',
  })

  useEffect(() => {
    fetchProgress()
  }, [])

  const fetchProgress = async () => {
    try {
      const res = await fetch('/api/progress')
      if (res.ok) {
        const data = await res.json()
        setProgressEntries(data)
      }
    } catch (error) {
      console.error('Error fetching progress:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.weight) {
      toast({
        title: "Erro",
        description: "O peso é obrigatório",
        variant: "destructive",
      })
      return
    }

    setIsSaving(true)

    try {
      const measurements: any = {}
      if (formData.waist) measurements.waist = parseFloat(formData.waist)
      if (formData.chest) measurements.chest = parseFloat(formData.chest)
      if (formData.arm) measurements.arm = parseFloat(formData.arm)
      if (formData.leg) measurements.leg = parseFloat(formData.leg)

      const res = await fetch('/api/progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          weight: parseFloat(formData.weight),
          measurements,
          workoutCompleted: formData.workoutCompleted,
          notes: formData.notes || null,
        }),
      })

      if (res.ok) {
        const newEntry = await res.json()
        setProgressEntries([newEntry, ...progressEntries])
        toast({
          title: "Progresso registrado! 📊",
          description: "Seu registro foi salvo com sucesso",
        })
        setIsDialogOpen(false)
        resetForm()
      } else {
        throw new Error('Failed to save progress')
      }
    } catch (error) {
      toast({
        title: "Erro",
        description: "Não foi possível registrar o progresso",
        variant: "destructive",
      })
    } finally {
      setIsSaving(false)
    }
  }

  const resetForm = () => {
    setFormData({
      weight: '',
      waist: '',
      chest: '',
      arm: '',
      leg: '',
      workoutCompleted: false,
      notes: '',
    })
  }

  const calculateWeightChange = () => {
    if (progressEntries.length < 2) return null
    const latest = progressEntries[0].weight
    const oldest = progressEntries[progressEntries.length - 1].weight
    const change = latest - oldest
    return {
      value: Math.abs(change),
      isPositive: change > 0,
      isNegative: change < 0,
    }
  }

  const weightChange = calculateWeightChange()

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
          <h1 className="text-3xl font-bold tracking-tight">Progresso</h1>
          <p className="text-muted-foreground mt-2">
            Acompanhe sua evolução e registre seus resultados
          </p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Registrar Progresso
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Registrar Progresso</DialogTitle>
              <DialogDescription>
                Adicione suas medidas e acompanhe sua evolução
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 mt-4">
              <div className="space-y-2">
                <Label htmlFor="weight">Peso (kg) *</Label>
                <Input
                  id="weight"
                  type="number"
                  step="0.1"
                  min="30"
                  max="300"
                  value={formData.weight}
                  onChange={(e) => setFormData({ ...formData, weight: e.target.value })}
                  placeholder="70.0"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="waist">Cintura (cm)</Label>
                  <Input
                    id="waist"
                    type="number"
                    step="0.1"
                    value={formData.waist}
                    onChange={(e) => setFormData({ ...formData, waist: e.target.value })}
                    placeholder="80.0"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="chest">Peito (cm)</Label>
                  <Input
                    id="chest"
                    type="number"
                    step="0.1"
                    value={formData.chest}
                    onChange={(e) => setFormData({ ...formData, chest: e.target.value })}
                    placeholder="95.0"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="arm">Braço (cm)</Label>
                  <Input
                    id="arm"
                    type="number"
                    step="0.1"
                    value={formData.arm}
                    onChange={(e) => setFormData({ ...formData, arm: e.target.value })}
                    placeholder="35.0"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="leg">Perna (cm)</Label>
                  <Input
                    id="leg"
                    type="number"
                    step="0.1"
                    value={formData.leg}
                    onChange={(e) => setFormData({ ...formData, leg: e.target.value })}
                    placeholder="55.0"
                  />
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <input
                  id="workout"
                  type="checkbox"
                  checked={formData.workoutCompleted}
                  onChange={(e) => setFormData({ ...formData, workoutCompleted: e.target.checked })}
                  className="w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary"
                />
                <Label htmlFor="workout" className="cursor-pointer">
                  Treinei hoje
                </Label>
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes">Anotações (opcional)</Label>
                <Textarea
                  id="notes"
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="Como você se sentiu? Alguma observação?"
                  rows={3}
                />
              </div>

              <Button type="submit" className="w-full" disabled={isSaving}>
                {isSaving ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Salvando...
                  </>
                ) : (
                  'Salvar Progresso'
                )}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Summary Card */}
      {weightChange && (
        <Card>
          <CardHeader>
            <CardTitle>Resumo da Evolução</CardTitle>
            <CardDescription>Desde o primeiro registro</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <TrendingUp className={`w-6 h-6 ${weightChange.isNegative ? 'text-green-500' : 'text-orange-500'}`} />
              <div>
                <p className="text-2xl font-bold">
                  {weightChange.isPositive ? '+' : '-'}{weightChange.value.toFixed(1)} kg
                </p>
                <p className="text-sm text-muted-foreground">
                  {weightChange.isNegative ? 'Você perdeu peso' : 'Você ganhou peso'}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Progress History */}
      <div>
        <h2 className="text-xl font-semibold mb-4">Histórico de Registros</h2>
        {progressEntries.length === 0 ? (
          <Card className="text-center py-12">
            <CardContent>
              <TrendingUp className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
              <CardTitle className="mb-2">Nenhum registro encontrado</CardTitle>
              <CardDescription className="mb-6">
                Comece a registrar seu progresso para acompanhar sua evolução
              </CardDescription>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {progressEntries.map((entry) => (
              <Card key={entry.id}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-lg">
                        {new Date(entry.date).toLocaleDateString('pt-BR', {
                          weekday: 'long',
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                        })}
                      </CardTitle>
                      <CardDescription className="flex items-center gap-2 mt-1">
                        <Calendar className="w-4 h-4" />
                        {entry.workoutCompleted ? (
                          <span className="flex items-center gap-1 text-green-600">
                            <CheckCircle className="w-4 h-4" />
                            Treinou neste dia
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 text-muted-foreground">
                            <XCircle className="w-4 h-4" />
                            Não treinou
                          </span>
                        )}
                      </CardDescription>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-bold">{entry.weight} kg</p>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {Object.keys(entry.measurements).length > 0 && (
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                      {entry.measurements.waist && (
                        <div>
                          <p className="text-xs text-muted-foreground">Cintura</p>
                          <p className="font-medium">{entry.measurements.waist} cm</p>
                        </div>
                      )}
                      {entry.measurements.chest && (
                        <div>
                          <p className="text-xs text-muted-foreground">Peito</p>
                          <p className="font-medium">{entry.measurements.chest} cm</p>
                        </div>
                      )}
                      {entry.measurements.arm && (
                        <div>
                          <p className="text-xs text-muted-foreground">Braço</p>
                          <p className="font-medium">{entry.measurements.arm} cm</p>
                        </div>
                      )}
                      {entry.measurements.leg && (
                        <div>
                          <p className="text-xs text-muted-foreground">Perna</p>
                          <p className="font-medium">{entry.measurements.leg} cm</p>
                        </div>
                      )}
                    </div>
                  )}
                  {entry.notes && (
                    <div className="mt-2 p-3 bg-muted rounded-lg">
                      <p className="text-sm">{entry.notes}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
