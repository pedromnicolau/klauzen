'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useToast } from '@/hooks/use-toast'
import { Apple, Loader2, Plus, Calendar, Flame, Sparkles, Pencil, Trash2, Copy, Check, X } from 'lucide-react'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { DialogFooter } from '@/components/ui/dialog'
import AIGeneratorChat from '@/components/ai-chat-generator'
import ManualMealForm from '@/components/manual-meal-form'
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

type Food = {
  id: string
  name: string
  quantity: number
  unit: string
  calories: number
  protein?: number
  carbs?: number
  fats?: number
  order: number
}

type MealItem = {
  id: string
  name: string
  order: number
  foods: Food[]
}

type Macros = {
  calories: number
  protein: number
  carbs: number
  fats: number
}

type MealPlan = {
  id: string
  planName: string
  macros: Macros
  meals: any
  mealItems?: MealItem[]
  createdAt: string
}

export default function NutritionPage() {
  const { toast } = useToast()
  const [mealPlans, setMealPlans] = useState<MealPlan[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [selectedPlan, setSelectedPlan] = useState<MealPlan | null>(null)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isChatOpen, setIsChatOpen] = useState(false)
  const [isManualFormOpen, setIsManualFormOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [planToDelete, setPlanToDelete] = useState<string | null>(null)
  const [editingFood, setEditingFood] = useState<{ mealItemId: string, food: Food } | null>(null)
  const [isAddMealDialogOpen, setIsAddMealDialogOpen] = useState(false)
  const [newMealName, setNewMealName] = useState('')
  const [isAddingMeal, setIsAddingMeal] = useState(false)
  const [isAddFoodDialogOpen, setIsAddFoodDialogOpen] = useState(false)
  const [selectedMealItemId, setSelectedMealItemId] = useState<string | null>(null)
  const [newFood, setNewFood] = useState({
    name: '',
    quantity: 0,
    unit: 'g',
    calories: 0,
    protein: 0,
    carbs: 0,
    fats: 0,
  })
  const [isAddingFood, setIsAddingFood] = useState(false)
  const [isEditingPlanName, setIsEditingPlanName] = useState(false)
  const [editedPlanName, setEditedPlanName] = useState('')
  const [isSavingPlanName, setIsSavingPlanName] = useState(false)

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

  useEffect(() => {
    fetchMealPlans()
  }, [])

  const fetchMealPlans = async () => {
    try {
      const res = await fetch('/api/meals')
      if (res.ok) {
        const data = await res.json()
        setMealPlans(data)
      }
    } catch (error) {
      console.error('Error fetching meal plans:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const loadMealItems = async (mealId: string) => {
    try {
      const res = await fetch(`/api/meal-items?mealId=${mealId}`)
      if (res.ok) {
        const mealItems = await res.json()
        return mealItems
      }
    } catch (error) {
      console.error('Error loading meal items:', error)
    }
    return []
  }

  const handleViewPlan = async (plan: MealPlan) => {
    const mealItems = await loadMealItems(plan.id)
    setSelectedPlan({ ...plan, mealItems })
    setEditedPlanName(plan.planName)
    setIsEditingPlanName(false)
    setIsDialogOpen(true)
  }

  const handleDeleteFood = async (foodId: string) => {
    try {
      const res = await fetch(`/api/foods/${foodId}`, {
        method: 'DELETE',
      })

      if (res.ok) {
        if (selectedPlan) {
          const mealItems = await loadMealItems(selectedPlan.id)
          setSelectedPlan({ ...selectedPlan, mealItems })
        }
        toast({
          title: "Alimento excluído! 🗑️",
          description: "O alimento foi removido com sucesso",
        })
      }
    } catch (error) {
      toast({
        title: "Erro ao excluir",
        description: "Não foi possível excluir o alimento",
        variant: "destructive",
      })
    }
  }

  const handleUpdateFood = async (foodId: string, data: Partial<Food>) => {
    try {
      const res = await fetch(`/api/foods/${foodId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })

      if (res.ok) {
        if (selectedPlan) {
          const mealItems = await loadMealItems(selectedPlan.id)
          setSelectedPlan({ ...selectedPlan, mealItems })
        }
        setEditingFood(null)
        toast({
          title: "Alimento atualizado! ✅",
          description: "As alterações foram salvas",
        })
      }
    } catch (error) {
      toast({
        title: "Erro ao atualizar",
        description: "Não foi possível salvar as alterações",
        variant: "destructive",
      })
    }
  }

  const handleDeleteMealItem = async (mealItemId: string) => {
    try {
      const res = await fetch(`/api/meal-items/${mealItemId}`, {
        method: 'DELETE',
      })

      if (res.ok) {
        if (selectedPlan) {
          const mealItems = await loadMealItems(selectedPlan.id)
          setSelectedPlan({ ...selectedPlan, mealItems })
        }
        toast({
          title: "Refeição excluída! 🗑️",
          description: "A refeição foi removida com sucesso",
        })
      }
    } catch (error) {
      toast({
        title: "Erro ao excluir",
        description: "Não foi possível excluir a refeição",
        variant: "destructive",
      })
    }
  }

  const handleDuplicateMealItem = async (mealItemId: string) => {
    try {
      const res = await fetch(`/api/meal-items/${mealItemId}/duplicate`, {
        method: 'POST',
      })

      if (res.ok) {
        if (selectedPlan) {
          const mealItems = await loadMealItems(selectedPlan.id)
          setSelectedPlan({ ...selectedPlan, mealItems })
        }
        toast({
          title: "Refeição duplicada! 📋",
          description: "A refeição foi copiada com sucesso",
        })
      } else {
        throw new Error('Failed to duplicate meal item')
      }
    } catch (error) {
      toast({
        title: "Erro ao duplicar",
        description: "Não foi possível duplicar a refeição",
        variant: "destructive",
      })
    }
  }

  const handleSavePlanName = async () => {
    if (!selectedPlan || !editedPlanName.trim()) {
      toast({
        title: "Erro",
        description: "O nome da dieta não pode estar vazio",
        variant: "destructive",
      })
      return
    }

    setIsSavingPlanName(true)

    try {
      const res = await fetch(`/api/meals/${selectedPlan.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          planName: editedPlanName.trim(),
          meals: selectedPlan.meals,
          macros: selectedPlan.macros,
        }),
      })

      if (res.ok) {
        const updatedPlan = await res.json()
        setSelectedPlan({ ...selectedPlan, planName: updatedPlan.planName })
        
        // Atualizar a lista de planos
        setMealPlans(prev => 
          prev.map(plan => 
            plan.id === selectedPlan.id 
              ? { ...plan, planName: updatedPlan.planName }
              : plan
          )
        )

        setIsEditingPlanName(false)
        toast({
          title: "Nome atualizado! ✅",
          description: "O nome da dieta foi alterado com sucesso",
        })
      } else {
        throw new Error('Failed to update plan name')
      }
    } catch (error) {
      toast({
        title: "Erro ao salvar",
        description: "Não foi possível atualizar o nome da dieta",
        variant: "destructive",
      })
    } finally {
      setIsSavingPlanName(false)
    }
  }

  const handleDeleteMealPlan = async (planId: string) => {
    try {
      const res = await fetch(`/api/meals/${planId}`, {
        method: 'DELETE',
      })

      if (res.ok) {
        setMealPlans(mealPlans.filter(p => p.id !== planId))
        setIsDialogOpen(false)
        setIsDeleteDialogOpen(false)
        toast({
          title: "Plano excluído! 🗑️",
          description: "O plano alimentar foi removido com sucesso",
        })
      }
    } catch (error) {
      toast({
        title: "Erro ao excluir",
        description: "Não foi possível excluir o plano",
        variant: "destructive",
      })
    }
  }

  const handleAddMealItem = async () => {
    if (!newMealName.trim()) {
      toast({
        title: "Erro",
        description: "Digite um nome para a refeição",
        variant: "destructive",
      })
      return
    }

    if (!selectedPlan) return

    setIsAddingMeal(true)

    try {
      const nextOrder = (selectedPlan.mealItems?.length || 0)
      const response = await fetch('/api/meal-items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mealId: selectedPlan.id,
          name: newMealName,
          order: nextOrder,
          foods: [],
        }),
      })

      if (!response.ok) throw new Error('Failed to add meal item')

      const newMealItem = await response.json()
      
      // Atualizar o plano selecionado com o novo meal item
      setSelectedPlan({
        ...selectedPlan,
        mealItems: [...(selectedPlan.mealItems || []), newMealItem]
      })

      toast({
        title: "Refeição adicionada! ✅",
        description: "Nova refeição foi adicionada ao plano",
      })

      setNewMealName('')
      setIsAddMealDialogOpen(false)
    } catch (error) {
      console.error('Error adding meal item:', error)
      toast({
        title: "Erro ao adicionar refeição",
        description: "Não foi possível adicionar a refeição",
        variant: "destructive",
      })
    } finally {
      setIsAddingMeal(false)
    }
  }

  const handleAddFood = async () => {
    if (!newFood.name.trim()) {
      toast({
        title: "Erro",
        description: "Digite um nome para o alimento",
        variant: "destructive",
      })
      return
    }

    if (!selectedMealItemId || !selectedPlan) return

    setIsAddingFood(true)

    try {
      const mealItem = selectedPlan.mealItems?.find(m => m.id === selectedMealItemId)
      const nextOrder = mealItem?.foods?.length || 0

      const response = await fetch('/api/foods', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mealItemId: selectedMealItemId,
          name: newFood.name,
          quantity: newFood.quantity,
          unit: newFood.unit,
          calories: newFood.calories,
          protein: newFood.protein,
          carbs: newFood.carbs,
          fats: newFood.fats,
          order: nextOrder,
        }),
      })

      if (!response.ok) throw new Error('Failed to add food')

      // Recarregar os meal items
      const mealItems = await loadMealItems(selectedPlan.id)
      setSelectedPlan({ ...selectedPlan, mealItems })

      toast({
        title: "Alimento adicionado! ✅",
        description: "O novo alimento foi adicionado à refeição",
      })

      // Resetar form
      setNewFood({
        name: '',
        quantity: 0,
        unit: 'g',
        calories: 0,
        protein: 0,
        carbs: 0,
        fats: 0,
      })
      setIsAddFoodDialogOpen(false)
      setSelectedMealItemId(null)
    } catch (error) {
      console.error('Error adding food:', error)
      toast({
        title: "Erro ao adicionar alimento",
        description: "Não foi possível adicionar o alimento",
        variant: "destructive",
      })
    } finally {
      setIsAddingFood(false)
    }
  }

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event

    if (!over || active.id === over.id || !selectedPlan?.mealItems) {
      return
    }

    const mealItems = selectedPlan.mealItems
    const oldIndex = mealItems.findIndex((item) => item.id === active.id)
    const newIndex = mealItems.findIndex((item) => item.id === over.id)

    const newMealItems = arrayMove(mealItems, oldIndex, newIndex)

    // Atualizar UI otimisticamente
    setSelectedPlan({
      ...selectedPlan,
      mealItems: newMealItems
    })

    // Atualizar ordem no backend
    try {
      await Promise.all(
        newMealItems.map((item, index) => 
          fetch(`/api/meal-items/${item.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ order: index }),
          })
        )
      )

      toast({
        title: "Ordem atualizada! ✅",
        description: "A ordem das refeições foi alterada",
      })
    } catch (error) {
      console.error('Error updating meal order:', error)
      toast({
        title: "Erro",
        description: "Não foi possível atualizar a ordem",
        variant: "destructive",
      })
      // Reverter mudança em caso de erro
      setSelectedPlan({
        ...selectedPlan,
        mealItems: mealItems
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

  // Sortable Meal Item Component
  function SortableMealItem({ mealItem, children }: { mealItem: any, children: React.ReactNode }) {
    const {
      attributes,
      listeners,
      setNodeRef,
      transform,
      transition,
      isDragging,
    } = useSortable({ id: mealItem.id })

    const style = {
      transform: CSS.Transform.toString(transform),
      transition,
      opacity: isDragging ? 0.5 : 1,
    }

    return (
      <div ref={setNodeRef} style={style}>
        <Card className="border-2">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 flex-1">
                <button
                  className="cursor-grab active:cursor-grabbing touch-none p-1 hover:bg-muted rounded"
                  {...attributes}
                  {...listeners}
                >
                  <GripVertical className="h-5 w-5 text-muted-foreground" />
                </button>
                <CardTitle className="text-lg">{mealItem.name}</CardTitle>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="ghost"
                  onClick={() => handleDuplicateMealItem(mealItem.id)}
                >
                  <Copy className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => handleDeleteMealItem(mealItem.id)}
                >
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            </div>
          </CardHeader>
          {children}
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Nutrição</h1>
          <p className="text-muted-foreground mt-2">
            Gere e acompanhe seus planos alimentares personalizados
          </p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-2">
        <Button onClick={() => setIsManualFormOpen(true)} variant="outline" className="w-full sm:w-auto whitespace-nowrap">
          <Plus className="mr-2 h-4 w-4" />
          Criar Dieta Manualmente
        </Button>
        <Button onClick={() => setIsChatOpen(true)} className="w-full sm:w-auto whitespace-nowrap">
          <Sparkles className="mr-2 h-4 w-4" />
          Gerar com IA
        </Button>
      </div>

      <ManualMealForm
        isOpen={isManualFormOpen}
        onClose={() => setIsManualFormOpen(false)}
        onSuccess={fetchMealPlans}
      />

      <AIGeneratorChat
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        onSuccess={fetchMealPlans}
        title="Gerar Plano Alimentar Personalizado"
        description="Descreva suas necessidades alimentares. Por exemplo: 'Quero uma dieta de 2000 calorias para ganho de massa muscular, vegetariana'"
        placeholder="Exemplo: Dieta de 1800 calorias para emagrecimento, sem lactose..."
        icon={<Apple className="w-5 h-5 text-primary" />}
        apiEndpoint="/api/meals/generate"
        successMessage="✅ Perfeito! Seu plano alimentar foi gerado com sucesso! Você pode fechar esse diálogo e visualizar seu novo plano."
      />

      {mealPlans.length === 0 ? (
        <Card className="text-center py-12">
          <CardContent>
            <Apple className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
            <CardTitle className="mb-2">Nenhum plano alimentar encontrado</CardTitle>
            <CardDescription className="mb-6">
              Crie sua primeira dieta manualmente ou gere com IA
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
          {mealPlans.map((plan) => (
            <Card key={plan.id} className="hover:border-primary transition-colors cursor-pointer" onClick={() => handleViewPlan(plan)}>
              <CardHeader>
                <div className="flex items-start justify-between mb-2">
                  <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                    <Apple className="w-6 h-6 text-primary" />
                  </div>
                  <Calendar className="w-4 h-4 text-muted-foreground" />
                </div>
                <CardTitle>{plan.planName}</CardTitle>
                <CardDescription>
                  {plan.macros.calories} kcal • {plan.macros.protein}g proteína
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Flame className="w-4 w-4" />
                  <span>
                    {plan.macros.carbs}g carbs • {plan.macros.fats}g gorduras
                  </span>
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  Criado em {new Date(plan.createdAt).toLocaleDateString('pt-BR')}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-4xl max-h-[85vh] overflow-y-auto overflow-x-hidden">
          <DialogHeader>
            {isEditingPlanName ? (
              <div className="flex items-center gap-2">
                <Input
                  value={editedPlanName}
                  onChange={(e) => setEditedPlanName(e.target.value)}
                  className="text-lg font-semibold"
                  placeholder="Nome da dieta"
                  autoFocus
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      handleSavePlanName()
                    } else if (e.key === 'Escape') {
                      setIsEditingPlanName(false)
                      setEditedPlanName(selectedPlan?.planName || '')
                    }
                  }}
                />
                <Button
                  size="sm"
                  onClick={handleSavePlanName}
                  disabled={isSavingPlanName}
                  variant="ghost"
                  className="h-9 w-9 p-0"
                >
                  {isSavingPlanName ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Check className="h-4 w-4 text-green-500" />
                  )}
                </Button>
                <Button
                  size="sm"
                  onClick={() => {
                    setIsEditingPlanName(false)
                    setEditedPlanName(selectedPlan?.planName || '')
                  }}
                  variant="ghost"
                  className="h-9 w-9 p-0"
                  disabled={isSavingPlanName}
                >
                  <X className="h-4 w-4 text-muted-foreground" />
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <DialogTitle className="flex-1">{selectedPlan?.planName}</DialogTitle>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setIsEditingPlanName(true)}
                  className="h-8 w-8 p-0"
                >
                  <Pencil className="h-4 w-4" />
                </Button>
              </div>
            )}
            <DialogDescription>
              {selectedPlan?.macros.calories} kcal • 
              {selectedPlan?.macros.protein}g proteína • 
              {selectedPlan?.macros.carbs}g carboidratos • 
              {selectedPlan?.macros.fats}g gorduras
            </DialogDescription>
          </DialogHeader>

          {selectedPlan && (
            <div className="flex gap-2 pt-2">
              <Button 
                size="lg" 
                variant="outline"
                onClick={() => {
                  setPlanToDelete(selectedPlan.id)
                  setIsDeleteDialogOpen(true)
                }}
              >
                <Trash2 className="mr-2 h-5 w-5 text-destructive" />
                Excluir Dieta
              </Button>
            </div>
          )}

          <div className="space-y-4 mt-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Refeições</h3>
              <Button size="sm" onClick={() => setIsAddMealDialogOpen(true)} variant="outline">
                <Plus className="h-4 w-4 mr-2" />
                Adicionar Refeição
              </Button>
            </div>

            {selectedPlan?.mealItems && selectedPlan.mealItems.length > 0 ? (
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={handleDragEnd}
              >
                <SortableContext
                  items={selectedPlan.mealItems.map((item) => item.id)}
                  strategy={verticalListSortingStrategy}
                >
                  {selectedPlan.mealItems.map((mealItem) => (
                    <SortableMealItem key={mealItem.id} mealItem={mealItem}>
                      <CardContent className="space-y-2">
                    {mealItem.foods.map((food) => (
                      <div key={food.id} className="border-l-2 border-primary pl-3 py-2">
                        {editingFood?.food.id === food.id ? (
                          <div className="space-y-3 p-4 bg-muted/50 rounded-md">
                            <div className="space-y-3">
                              <div>
                                <Label className="text-xs text-muted-foreground">Nome do Alimento</Label>
                                <Input
                                  value={editingFood.food.name}
                                  onChange={(e) => setEditingFood({
                                    ...editingFood,
                                    food: { ...editingFood.food, name: e.target.value }
                                  })}
                                  placeholder="Ex: Peito de frango"
                                />
                              </div>
                              <div className="grid grid-cols-2 gap-2">
                                <div>
                                  <Label className="text-xs text-muted-foreground">Quantidade</Label>
                                  <Input
                                    type="number"
                                    value={editingFood.food.quantity}
                                    onChange={(e) => setEditingFood({
                                      ...editingFood,
                                      food: { ...editingFood.food, quantity: parseFloat(e.target.value) || 0 }
                                    })}
                                    placeholder="100"
                                  />
                                </div>
                                <div>
                                  <Label className="text-xs text-muted-foreground">Unidade</Label>
                                  <Select
                                    value={editingFood.food.unit}
                                    onValueChange={(value) => setEditingFood({
                                      ...editingFood,
                                      food: { ...editingFood.food, unit: value }
                                    })}
                                  >
                                    <SelectTrigger>
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="g">gramas (g)</SelectItem>
                                      <SelectItem value="ml">ml</SelectItem>
                                      <SelectItem value="un">unidade</SelectItem>
                                    </SelectContent>
                                  </Select>
                                </div>
                              </div>
                            </div>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                              <div>
                                <Label className="text-xs text-muted-foreground">Cal (kcal)</Label>
                                <Input
                                  type="number"
                                  value={editingFood.food.calories}
                                  onChange={(e) => setEditingFood({
                                    ...editingFood,
                                    food: { ...editingFood.food, calories: parseFloat(e.target.value) || 0 }
                                  })}
                                  placeholder="0"
                                />
                              </div>
                              <div>
                                <Label className="text-xs text-muted-foreground">Prot (g)</Label>
                                <Input
                                  type="number"
                                  value={editingFood.food.protein ?? 0}
                                  onChange={(e) => setEditingFood({
                                    ...editingFood,
                                    food: { ...editingFood.food, protein: parseFloat(e.target.value) || 0 }
                                  })}
                                  placeholder="0"
                                />
                              </div>
                              <div>
                                <Label className="text-xs text-muted-foreground">Carbs (g)</Label>
                                <Input
                                  type="number"
                                  value={editingFood.food.carbs ?? 0}
                                  onChange={(e) => setEditingFood({
                                    ...editingFood,
                                    food: { ...editingFood.food, carbs: parseFloat(e.target.value) || 0 }
                                  })}
                                  placeholder="0"
                                />
                              </div>
                              <div>
                                <Label className="text-xs text-muted-foreground">Gord (g)</Label>
                                <Input
                                  type="number"
                                  value={editingFood.food.fats ?? 0}
                                  onChange={(e) => setEditingFood({
                                    ...editingFood,
                                    food: { ...editingFood.food, fats: parseFloat(e.target.value) || 0 }
                                  })}
                                  placeholder="0"
                                />
                              </div>
                            </div>
                            <div className="flex gap-2 pt-2">
                              <Button
                                onClick={() => handleUpdateFood(food.id, editingFood.food)}
                              >
                                Salvar Alterações
                              </Button>
                              <Button
                                variant="outline"
                                onClick={() => setEditingFood(null)}
                              >
                                Cancelar
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex justify-between items-start">
                            <div className="flex-1">
                              <p className="font-medium">{food.name}</p>
                              <div className="flex gap-3 text-xs text-muted-foreground mt-1">
                                <span>{food.quantity}{food.unit}</span>
                                <span>{food.calories} kcal</span>
                                {food.protein !== undefined && food.protein !== null && <span>{food.protein}g ptn</span>}
                                {food.carbs !== undefined && food.carbs !== null && <span>{food.carbs}g carb</span>}
                                {food.fats !== undefined && food.fats !== null && <span>{food.fats}g gord</span>}
                              </div>
                            </div>
                            <div className="flex gap-1">
                              <Button
                                
                                variant="ghost"
                                onClick={() => setEditingFood({ mealItemId: mealItem.id, food })}
                              >
                                <Pencil className="h-4 w-4" />
                              </Button>
                              <Button
                                
                                variant="ghost"
                                onClick={() => handleDeleteFood(food.id)}
                              >
                                <Trash2 className="h-4 w-4 text-destructive" />
                              </Button>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full mt-3 border-dashed"
                      onClick={() => {
                        setSelectedMealItemId(mealItem.id)
                        setIsAddFoodDialogOpen(true)
                      }}
                    >
                      <Plus className="mr-2 h-4 w-4" />
                      Adicionar Alimento
                    </Button>
                      </CardContent>
                    </SortableMealItem>
                  ))}
                </SortableContext>
              </DndContext>
            ) : (
              <p className="text-muted-foreground text-center py-8">
                Nenhuma refeição encontrada neste plano.
              </p>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Tem certeza?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação não pode ser desfeita. O plano alimentar será excluído permanentemente.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => planToDelete && handleDeleteMealPlan(planToDelete)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={isAddMealDialogOpen} onOpenChange={setIsAddMealDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Adicionar Refeição</DialogTitle>
            <DialogDescription>
              Digite o nome da nova refeição que deseja adicionar ao plano
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="meal-name">Nome da Refeição *</Label>
              <Input
                id="meal-name"
                placeholder="Ex: Lanche da Tarde"
                value={newMealName}
                onChange={(e) => setNewMealName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !isAddingMeal) {
                    handleAddMealItem()
                  }
                }}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setIsAddMealDialogOpen(false)
                setNewMealName('')
              }}
              disabled={isAddingMeal}
            >
              Cancelar
            </Button>
            <Button
              onClick={handleAddMealItem}
              disabled={isAddingMeal || !newMealName.trim()}
            >
              {isAddingMeal ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Adicionando...
                </>
              ) : (
                <>
                  <Plus className="mr-2 h-4 w-4" />
                  Adicionar
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isAddFoodDialogOpen} onOpenChange={setIsAddFoodDialogOpen}>
        <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-2xl max-h-[85vh] overflow-y-auto overflow-x-hidden">
          <DialogHeader>
            <DialogTitle>Adicionar Alimento</DialogTitle>
            <DialogDescription>
              Preencha os dados do alimento que deseja adicionar à refeição
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="food-name" className="text-xs">Nome do Alimento *</Label>
              <Input
                id="food-name"
                placeholder="Ex: Peito de frango grelhado"
                value={newFood.name}
                onChange={(e) => setNewFood({ ...newFood, name: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="food-quantity" className="text-xs">Quantidade *</Label>
                <Input
                  id="food-quantity"
                  type="number"
                  min="0"
                  step="0.1"
                  placeholder="100"
                  value={newFood.quantity || ''}
                  onChange={(e) => setNewFood({ ...newFood, quantity: parseFloat(e.target.value) || 0 })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="food-unit" className="text-xs">Unidade *</Label>
                <Select
                  value={newFood.unit}
                  onValueChange={(value) => setNewFood({ ...newFood, unit: value })}
                >
                  <SelectTrigger id="food-unit">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="g">gramas (g)</SelectItem>
                    <SelectItem value="ml">mililitros (ml)</SelectItem>
                    <SelectItem value="un">unidade</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="space-y-2">
                <Label htmlFor="food-calories" className="text-xs">Cal (kcal) *</Label>
                <Input
                  id="food-calories"
                  type="number"
                  min="0"
                  placeholder="0"
                  value={newFood.calories || ''}
                  onChange={(e) => setNewFood({ ...newFood, calories: parseFloat(e.target.value) || 0 })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="food-protein" className="text-xs">Prot (g)</Label>
                <Input
                  id="food-protein"
                  type="number"
                  min="0"
                  step="0.1"
                  placeholder="0"
                  value={newFood.protein || ''}
                  onChange={(e) => setNewFood({ ...newFood, protein: parseFloat(e.target.value) || 0 })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="food-carbs" className="text-xs">Carbs (g)</Label>
                <Input
                  id="food-carbs"
                  type="number"
                  min="0"
                  step="0.1"
                  placeholder="0"
                  value={newFood.carbs || ''}
                  onChange={(e) => setNewFood({ ...newFood, carbs: parseFloat(e.target.value) || 0 })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="food-fats" className="text-xs">Gord (g)</Label>
                <Input
                  id="food-fats"
                  type="number"
                  min="0"
                  step="0.1"
                  placeholder="0"
                  value={newFood.fats || ''}
                  onChange={(e) => setNewFood({ ...newFood, fats: parseFloat(e.target.value) || 0 })}
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setIsAddFoodDialogOpen(false)
                setSelectedMealItemId(null)
                setNewFood({
                  name: '',
                  quantity: 0,
                  unit: 'g',
                  calories: 0,
                  protein: 0,
                  carbs: 0,
                  fats: 0,
                })
              }}
              disabled={isAddingFood}
            >
              Cancelar
            </Button>
            <Button
              onClick={handleAddFood}
              disabled={isAddingFood || !newFood.name.trim() || !newFood.quantity || !newFood.calories}
            >
              {isAddingFood ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Adicionando...
                </>
              ) : (
                <>
                  <Plus className="mr-2 h-4 w-4" />
                  Adicionar
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
