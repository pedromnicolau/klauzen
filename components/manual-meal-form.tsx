'use client'

import { useState } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useToast } from '@/hooks/use-toast'
import { Plus, Trash2, Loader2, Sparkles } from 'lucide-react'

type Food = {
  id: string
  name: string
  quantity: number
  unit: string
  calories: number
  protein?: number
  carbs?: number
  fats?: number
}

type MealItem = {
  id: string
  name: string
  foods: Food[]
}

type ManualMealFormProps = {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
}

export default function ManualMealForm({ isOpen, onClose, onSuccess }: ManualMealFormProps) {
  const { toast } = useToast()
  const [isLoading, setIsLoading] = useState(false)
  const [estimatingFoodId, setEstimatingFoodId] = useState<string | null>(null)
  const [planName, setPlanName] = useState('')
  const [mealItems, setMealItems] = useState<MealItem[]>([
    { id: '1', name: 'Café da Manhã', foods: [] }
  ])

  const addMealItem = () => {
    const newId = String(Date.now())
    setMealItems([...mealItems, { id: newId, name: '', foods: [] }])
  }

  const removeMealItem = (id: string) => {
    if (mealItems.length <= 1) {
      toast({
        title: "Atenção",
        description: "Você precisa ter pelo menos uma refeição",
        variant: "destructive",
      })
      return
    }
    setMealItems(mealItems.filter(m => m.id !== id))
  }

  const updateMealItemName = (id: string, name: string) => {
    setMealItems(mealItems.map(m => m.id === id ? { ...m, name } : m))
  }

  const addFood = (mealItemId: string) => {
    setMealItems(mealItems.map(m => {
      if (m.id === mealItemId) {
        return {
          ...m,
          foods: [...m.foods, {
            id: String(Date.now()),
            name: '',
            quantity: 0,
            unit: 'g',
            calories: 0,
            protein: 0,
            carbs: 0,
            fats: 0,
          }]
        }
      }
      return m
    }))
  }

  const removeFood = (mealItemId: string, foodId: string) => {
    setMealItems(mealItems.map(m => {
      if (m.id === mealItemId) {
        return {
          ...m,
          foods: m.foods.filter(f => f.id !== foodId)
        }
      }
      return m
    }))
  }

  const updateFood = (mealItemId: string, foodId: string, field: string, value: any) => {
    setMealItems(mealItems.map(m => {
      if (m.id === mealItemId) {
        return {
          ...m,
          foods: m.foods.map(f => f.id === foodId ? { ...f, [field]: value } : f)
        }
      }
      return m
    }))
  }

  const estimateNutrition = async (mealItemId: string, foodId: string) => {
    const mealItem = mealItems.find(m => m.id === mealItemId)
    const food = mealItem?.foods.find(f => f.id === foodId)

    if (!food || !food.name || !food.quantity) {
      toast({
        title: "Atenção",
        description: "Preencha o nome e a quantidade do alimento primeiro",
        variant: "destructive",
      })
      return
    }

    setEstimatingFoodId(foodId)

    try {
      const response = await fetch('/api/foods/estimate-nutrition', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          foodName: food.name,
          quantity: food.quantity,
          unit: food.unit,
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to estimate nutrition')
      }

      const data = await response.json()

      // Atualizar os valores do alimento
      setMealItems(mealItems.map(m => {
        if (m.id === mealItemId) {
          return {
            ...m,
            foods: m.foods.map(f => 
              f.id === foodId 
                ? { ...f, ...data }
                : f
            )
          }
        }
        return m
      }))

      toast({
        title: "Valores estimados! ✨",
        description: "Os valores nutricionais foram calculados automaticamente",
      })
    } catch (error) {
      console.error('Error estimating nutrition:', error)
      toast({
        title: "Erro",
        description: "Não foi possível estimar os valores. Tente novamente.",
        variant: "destructive",
      })
    } finally {
      setEstimatingFoodId(null)
    }
  }

  const calculateTotals = () => {
    let totalCalories = 0
    let totalProtein = 0
    let totalCarbs = 0
    let totalFats = 0

    mealItems.forEach(mealItem => {
      mealItem.foods.forEach(food => {
        totalCalories += food.calories || 0
        totalProtein += food.protein || 0
        totalCarbs += food.carbs || 0
        totalFats += food.fats || 0
      })
    })

    return { totalCalories, totalProtein, totalCarbs, totalFats }
  }

  const handleSubmit = async () => {
    if (!planName.trim()) {
      toast({
        title: "Erro",
        description: "Digite um nome para a dieta",
        variant: "destructive",
      })
      return
    }

    if (mealItems.some(m => !m.name.trim())) {
      toast({
        title: "Erro",
        description: "Todas as refeições precisam ter um nome",
        variant: "destructive",
      })
      return
    }

    if (mealItems.some(m => m.foods.length === 0)) {
      toast({
        title: "Erro",
        description: "Todas as refeições precisam ter pelo menos um alimento",
        variant: "destructive",
      })
      return
    }

    setIsLoading(true)

    try {
      const totals = calculateTotals()

      // Criar o plano de refeição
      const mealResponse = await fetch('/api/meals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          planName,
          meals: { breakfast: [], lunch: [], dinner: [], snacks: [] }, // Mantém compatibilidade
          macros: {
            calories: totals.totalCalories,
            protein: totals.totalProtein,
            carbs: totals.totalCarbs,
            fats: totals.totalFats,
          },
        }),
      })

      if (!mealResponse.ok) throw new Error('Failed to create meal plan')

      const meal = await mealResponse.json()

      // Criar meal items e foods
      for (let i = 0; i < mealItems.length; i++) {
        const mealItem = mealItems[i]
        await fetch('/api/meal-items', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mealId: meal.id,
            name: mealItem.name,
            order: i,
            foods: mealItem.foods,
          }),
        })
      }

      toast({
        title: "Dieta criada! 🥗",
        description: "Seu plano alimentar foi criado com sucesso",
      })

      // Resetar form
      setPlanName('')
      setMealItems([{ id: '1', name: 'Café da Manhã', foods: [] }])
      onSuccess()
      onClose()
    } catch (error) {
      console.error('Error creating meal plan:', error)
      toast({
        title: "Erro ao criar dieta",
        description: "Não foi possível criar o plano alimentar",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const totals = calculateTotals()

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-5xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Criar Dieta Manualmente</DialogTitle>
          <DialogDescription>
            Crie suas refeições personalizadas com alimentos e quantidades específicas
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          <div>
            <Label htmlFor="plan-name">Nome da Dieta *</Label>
            <Input
              id="plan-name"
              value={planName}
              onChange={(e) => setPlanName(e.target.value)}
              placeholder="Ex: Dieta de Ganho de Massa - 3000 kcal"
              className="mt-1"
            />
          </div>

          {/* Totais */}
          <Card className="bg-primary/5 border-primary/20">
            <CardHeader>
              <CardTitle className="text-lg">Totais do Dia</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Calorias</p>
                  <p className="text-2xl font-bold">{totals.totalCalories.toFixed(0)}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Proteínas</p>
                  <p className="text-2xl font-bold">{totals.totalProtein.toFixed(1)}g</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Carboidratos</p>
                  <p className="text-2xl font-bold">{totals.totalCarbs.toFixed(1)}g</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Gorduras</p>
                  <p className="text-2xl font-bold">{totals.totalFats.toFixed(1)}g</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Meal Items */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Label className="text-base">Refeições</Label>
              <Button onClick={addMealItem}  variant="outline">
                <Plus className="mr-2 h-4 w-4" />
                Adicionar Refeição
              </Button>
            </div>

            {mealItems.map((mealItem, mealIndex) => (
              <Card key={mealItem.id} className="border-2">
                <CardHeader className="pb-3">
                  <div className="flex items-center gap-3">
                    <Input
                      value={mealItem.name}
                      onChange={(e) => updateMealItemName(mealItem.id, e.target.value)}
                      placeholder="Nome da Refeição (ex: Almoço, Lanche da Tarde)"
                      className="flex-1"
                    />
                    <Button
                      onClick={() => removeMealItem(mealItem.id)}
                      
                      variant="ghost"
                      className="text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  {mealItem.foods.map((food, foodIndex) => (
                    <div key={food.id} className="space-y-2">
                      <div className="grid grid-cols-12 gap-2 items-start p-3 bg-muted/50 rounded-lg">
                        <div className="col-span-12 md:col-span-3">
                          <Input
                            value={food.name}
                            onChange={(e) => updateFood(mealItem.id, food.id, 'name', e.target.value)}
                            placeholder="Nome do alimento"
                            
                          />
                        </div>
                        <div className="col-span-6 md:col-span-2">
                          <Input
                            type="number"
                            value={food.quantity || ''}
                            onChange={(e) => updateFood(mealItem.id, food.id, 'quantity', parseFloat(e.target.value) || 0)}
                            placeholder="Qtd"
                            
                          />
                        </div>
                        <div className="col-span-6 md:col-span-1">
                          <Select
                            value={food.unit}
                            onValueChange={(value) => updateFood(mealItem.id, food.id, 'unit', value)}
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="qtd">Qtd</SelectItem>
                              <SelectItem value="g">g</SelectItem>
                              <SelectItem value="ml">ml</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="col-span-6 md:col-span-1">
                          <Input
                            type="number"
                            value={food.calories || ''}
                            onChange={(e) => updateFood(mealItem.id, food.id, 'calories', parseFloat(e.target.value) || 0)}
                            placeholder="Kcal"
                            
                          />
                        </div>
                        <div className="col-span-6 md:col-span-1">
                          <Input
                            type="number"
                            value={food.protein || ''}
                            onChange={(e) => updateFood(mealItem.id, food.id, 'protein', parseFloat(e.target.value) || 0)}
                            placeholder="Ptn"
                            
                          />
                        </div>
                        <div className="col-span-6 md:col-span-1">
                          <Input
                            type="number"
                            value={food.carbs || ''}
                            onChange={(e) => updateFood(mealItem.id, food.id, 'carbs', parseFloat(e.target.value) || 0)}
                            placeholder="Carb"
                            
                          />
                        </div>
                        <div className="col-span-6 md:col-span-1">
                          <Input
                            type="number"
                            value={food.fats || ''}
                            onChange={(e) => updateFood(mealItem.id, food.id, 'fats', parseFloat(e.target.value) || 0)}
                            placeholder="Gord"
                            
                          />
                        </div>
                        <div className="col-span-12 md:col-span-2 flex gap-1 justify-end">
                          <Button
                            onClick={() => estimateNutrition(mealItem.id, food.id)}
                            disabled={estimatingFoodId === food.id}
                            variant="outline"
                            size="sm"
                            className="text-xs"
                          >
                            {estimatingFoodId === food.id ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <Sparkles className="h-3 w-3" />
                            )}
                          </Button>
                          <Button
                            onClick={() => removeFood(mealItem.id, food.id)}
                            
                            variant="ghost"
                            size="sm"
                            className="text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}

                  <Button
                    onClick={() => addFood(mealItem.id)}
                    
                    variant="outline"
                    className="w-full"
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    Adicionar Alimento
                  </Button>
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
                'Criar Dieta'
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
