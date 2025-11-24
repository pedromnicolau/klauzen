"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, Plus, Trash2, GripVertical } from "lucide-react";
import { toast } from "sonner";

interface Exercise {
  id?: string;
  name: string;
  rounds: number;
  executionType: "time" | "reps";
  executionValue: number;
  restTime: number;
  order: number;
  imageUrl?: string;
  description?: string;
}

interface ManualWorkoutFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export function ManualWorkoutForm({ open, onOpenChange, onSuccess }: ManualWorkoutFormProps) {
  const [loading, setLoading] = useState(false);
  const [workoutName, setWorkoutName] = useState("");
  const [workoutDescription, setWorkoutDescription] = useState("");
  const [exercises, setExercises] = useState<Exercise[]>([
    {
      name: "",
      rounds: 1,
      executionType: "time",
      executionValue: 30,
      restTime: 10,
      order: 0,
    },
  ]);
  const [restBetweenExercises, setRestBetweenExercises] = useState<number[]>([]);

  const addExercise = () => {
    setExercises([
      ...exercises,
      {
        name: "",
        rounds: 1,
        executionType: "time",
        executionValue: 30,
        restTime: 10,
        order: exercises.length,
      },
    ]);
  };

  const addRestBetweenExercises = (afterIndex: number) => {
    const newRest = [...restBetweenExercises];
    // Adicionar um descanso de 30 segundos no índice especificado
    newRest[afterIndex] = 30;
    setRestBetweenExercises(newRest);
  };

  const removeExercise = (index: number) => {
    if (exercises.length === 1) {
      toast.error("É necessário ter pelo menos um exercício");
      return;
    }
    setExercises(exercises.filter((_, i) => i !== index));
    
    // Remover o descanso correspondente se existir
    if (index < restBetweenExercises.length) {
      const newRest = restBetweenExercises.filter((_, i) => i !== index);
      setRestBetweenExercises(newRest);
    }
  };

  const removeRestBetweenExercises = (index: number) => {
    const newRest = [...restBetweenExercises];
    newRest[index] = null as any; // Remover o descanso do índice especificado
    console.log('Removed rest at index:', index, 'new array:', newRest);
    setRestBetweenExercises(newRest);
  };

  const updateRestBetweenExercises = (index: number, value: number) => {
    const newRest = [...restBetweenExercises];
    newRest[index] = value;
    setRestBetweenExercises(newRest);
  };

  const updateExercise = (index: number, field: keyof Exercise, value: any) => {
    const newExercises = [...exercises];
    newExercises[index] = { ...newExercises[index], [field]: value };
    setExercises(newExercises);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!workoutName.trim()) {
      toast.error("Nome do treino é obrigatório");
      return;
    }

    const invalidExercise = exercises.find(ex => !ex.name.trim());
    if (invalidExercise) {
      toast.error("Todos os exercícios devem ter um nome");
      return;
    }

    setLoading(true);

    try {
      // Filtrar valores undefined do array de descansos e garantir que são números válidos
      const filteredRestBetweenExercises = restBetweenExercises
        .map((rest, index) => (rest !== undefined && rest !== null && !isNaN(rest) ? rest : null))
        .slice(0, exercises.length - 1); // Só precisa de n-1 descansos para n exercícios

      // Criar o treino
      const workoutResponse = await fetch("/api/workouts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: workoutName,
          description: workoutDescription,
          exercises: JSON.stringify([]), // Mantém compatibilidade com estrutura antiga
          restBetweenExercises: filteredRestBetweenExercises, // Enviar como array, não como string
        }),
      });

      if (!workoutResponse.ok) {
        throw new Error("Erro ao criar treino");
      }

      const workout = await workoutResponse.json();

      // Criar os exercícios
      for (const exercise of exercises) {
        const exerciseResponse = await fetch("/api/exercises", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            workoutId: workout.id,
            name: exercise.name,
            rounds: exercise.rounds,
            executionType: exercise.executionType,
            executionValue: exercise.executionValue,
            restTime: exercise.restTime,
            order: exercise.order,
            imageUrl: exercise.imageUrl,
            description: exercise.description,
          }),
        });

        if (!exerciseResponse.ok) {
          throw new Error("Erro ao criar exercício");
        }
      }

      toast.success("Treino criado com sucesso!");
      setWorkoutName("");
      setWorkoutDescription("");
      setExercises([
        {
          name: "",
          rounds: 1,
          executionType: "time",
          executionValue: 30,
          restTime: 10,
          order: 0,
        },
      ]);
      setRestBetweenExercises([]);
      onOpenChange(false);
      onSuccess();
    } catch (error) {
      console.error("Erro ao criar treino:", error);
      toast.error("Erro ao criar treino. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Criar Treino Manualmente</DialogTitle>
          <DialogDescription>
            Adicione os exercícios e configure o treino conforme sua necessidade.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-4">
            <div>
              <Label htmlFor="workoutName">Nome do Treino</Label>
              <Input
                id="workoutName"
                placeholder="Ex: Treino HIIT Iniciante"
                value={workoutName}
                onChange={(e) => setWorkoutName(e.target.value)}
                required
              />
            </div>

            <div>
              <Label htmlFor="workoutDescription">Descrição (opcional)</Label>
              <Textarea
                id="workoutDescription"
                placeholder="Descreva o objetivo deste treino..."
                value={workoutDescription}
                onChange={(e) => setWorkoutDescription(e.target.value)}
                rows={2}
              />
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Label className="text-lg font-semibold">Exercícios</Label>
              <Button type="button" onClick={addExercise} variant="outline" size="sm">
                <Plus className="h-4 w-4 mr-2" />
                Adicionar Exercício
              </Button>
            </div>

            {exercises.map((exercise, index) => (
              <div key={index} className="space-y-2">
                <div className="p-4 border rounded-lg space-y-4 bg-muted/50">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <GripVertical className="h-5 w-5 text-muted-foreground" />
                      <span className="font-medium">Exercício {index + 1}</span>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeExercise(index)}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2">
                    <Label>Nome do Exercício</Label>
                    <Input
                      placeholder="Ex: Flexão de braço"
                      value={exercise.name}
                      onChange={(e) => updateExercise(index, "name", e.target.value)}
                      required
                    />
                  </div>

                  <div className="md:col-span-2">
                    <Label>Descrição (Como Executar)</Label>
                    <Textarea
                      placeholder="Ex: Deite-se de bruços, apoie as mãos no chão na largura dos ombros, mantenha o corpo reto e empurre para cima..."
                      value={exercise.description || ""}
                      onChange={(e) => updateExercise(index, "description", e.target.value)}
                      rows={3}
                      className="resize-none"
                    />
                  </div>

                  <div>
                    <Label>Número de Rounds</Label>
                    <Input
                      type="number"
                      min="1"
                      value={exercise.rounds}
                      onChange={(e) => updateExercise(index, "rounds", parseInt(e.target.value))}
                    />
                  </div>

                  <div>
                    <Label>Tipo de Execução</Label>
                    <Select
                      value={exercise.executionType}
                      onValueChange={(value) => updateExercise(index, "executionType", value)}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="time">Por Tempo (segundos)</SelectItem>
                        <SelectItem value="reps">Por Repetições</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label>
                      {exercise.executionType === "time" ? "Tempo (segundos)" : "Repetições"}
                    </Label>
                    <Input
                      type="number"
                      min="1"
                      value={exercise.executionValue}
                      onChange={(e) => updateExercise(index, "executionValue", parseInt(e.target.value))}
                    />
                  </div>

                  <div>
                    <Label>Descanso entre séries (segundos)</Label>
                    <Input
                      type="number"
                      min="0"
                      value={exercise.restTime}
                      onChange={(e) => updateExercise(index, "restTime", parseInt(e.target.value))}
                    />
                  </div>
                </div>
              </div>

              {/* Descanso entre exercícios */}
              {index < exercises.length - 1 && (
                <div className="flex items-center justify-center my-2">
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
                      <Plus className="h-4 w-4 mr-2" />
                      Adicionar Descanso entre Exercícios
                    </Button>
                  )}
                </div>
              )}
            </div>
            ))}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Criando...
                </>
              ) : (
                "Criar Treino"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
