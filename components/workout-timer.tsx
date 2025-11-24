"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Play, Pause, SkipForward, CheckCircle2, X, Volume2, VolumeX, GripVertical, ArrowLeft, Plus, Minus } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import Image from "next/image";
import { useToast } from "@/hooks/use-toast";
import { useRouter } from "next/navigation";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

interface Exercise {
  id: string;
  name: string;
  rounds: number;
  executionType: "time" | "reps";
  executionValue: number;
  restTime: number;
  order: number;
  imageUrl?: string;
  description?: string;
}

interface WorkoutTimerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  exercises: Exercise[];
  workoutName: string;
  workoutId: string;
  preparationTime?: number; // Tempo de preparação em segundos (default: 10)
  restBetweenExercises?: number[]; // Array com tempos de descanso entre exercícios em segundos
  onExerciseOrderChange?: (exercises: Exercise[]) => void; // Callback para atualizar ordem dos exercícios
  onWorkoutComplete?: () => void; // Callback para quando o treino for concluído
  useDialog?: boolean; // Se false, renderiza conteúdo diretamente sem Dialog (para tela completa)
}

type Phase = "exercise" | "rest" | "rest-between-exercises" | "preparation" | "completed";

// Componente para exercício sortable (drag-and-drop)
function SortableExercise({ exercise }: { exercise: Exercise }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: exercise.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex items-center gap-3 p-4 bg-card border rounded-lg hover:border-primary transition-colors"
    >
      <button
        className="cursor-grab active:cursor-grabbing text-muted-foreground hover:text-primary"
        {...attributes}
        {...listeners}
      >
        <GripVertical className="w-5 h-5" />
      </button>
      <div className="flex-1">
        <h4 className="font-medium">{exercise.name}</h4>
        <p className="text-sm text-muted-foreground">
          {exercise.rounds} {exercise.rounds > 1 ? 'séries' : 'série'} •{' '}
          {exercise.executionType === 'time' 
            ? `${exercise.executionValue}s` 
            : `${exercise.executionValue} reps`}
          {exercise.restTime ? ` • Descanso: ${exercise.restTime}s` : ''}
        </p>
      </div>
    </div>
  );
}

export function WorkoutTimer({ 
  open, 
  onOpenChange, 
  exercises, 
  workoutName, 
  workoutId,
  preparationTime = 10,
  restBetweenExercises = [],
  onExerciseOrderChange,
  onWorkoutComplete,
  useDialog = true
}: WorkoutTimerProps) {
  // Log para debug dos dados recebidos
  console.log('WorkoutTimer Props:', {
    workoutName,
    workoutId,
    exercisesCount: exercises?.length,
    restBetweenExercises,
    restBetweenExercisesType: typeof restBetweenExercises,
    isArray: Array.isArray(restBetweenExercises),
  });

  const [currentExerciseIndex, setCurrentExerciseIndex] = useState(0);
  const [currentRound, setCurrentRound] = useState(1);
  const [phase, setPhase] = useState<Phase>("exercise");
  const [timeLeft, setTimeLeft] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(30); // Volume de 0 a 100
  const [hasPlayedWarningBeeps, setHasPlayedWarningBeeps] = useState(false);
  const [isFirstRoundOfTimeExercise, setIsFirstRoundOfTimeExercise] = useState(true);
  const [completionNotes, setCompletionNotes] = useState('');
  const [isSavingCompletion, setIsSavingCompletion] = useState(false);
  const [isEditingOrder, setIsEditingOrder] = useState(false);
  const [localExercises, setLocalExercises] = useState<Exercise[]>(exercises);
  const [hasAutoSaved, setHasAutoSaved] = useState(false); // Flag para controlar salvamento automático
  const audioContextRef = useRef<AudioContext | null>(null);
  const { toast } = useToast();
  const router = useRouter();

  const currentExercise = localExercises[currentExerciseIndex];
  const totalExercises = localExercises.length;
  const nextExercise = currentExerciseIndex < totalExercises - 1 ? localExercises[currentExerciseIndex + 1] : null;

  // Sensors para drag and drop
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Função para inicializar e retomar AudioContext (necessário para dispositivos móveis)
  const ensureAudioContext = useCallback(async () => {
    try {
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      }
      
      // Retomar contexto se estiver suspenso (crucial para iOS/Android)
      if (audioContextRef.current.state === 'suspended') {
        await audioContextRef.current.resume();
      }
      
      return audioContextRef.current;
    } catch (error) {
      console.error('Error ensuring audio context:', error);
      return null;
    }
  }, []);

  // Função para tocar beep único
  const playBeep = useCallback(async (frequency: number = 800, duration: number = 200) => {
    if (isMuted) return;
    
    try {
      const audioContext = await ensureAudioContext();
      if (!audioContext) return;
      
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      oscillator.frequency.value = frequency;
      oscillator.type = 'sine';
      
      // Ajustar volume baseado no slider (0-100 convertido para 0-0.5)
      const volumeLevel = (volume / 100) * 0.5;
      gainNode.gain.setValueAtTime(volumeLevel, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration / 1000);
      
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + duration / 1000);
    } catch (error) {
      console.error('Error playing beep:', error);
    }
  }, [isMuted, volume, ensureAudioContext]);

  // Função para tocar sequência de contagem: 3 beeps médios + 1 beep alto
  const playCountdownBeeps = useCallback(async () => {
    if (isMuted) return;
    
    // 3 beeps médios (700Hz) com 1 segundo de intervalo
    await playBeep(700, 150);
    setTimeout(async () => await playBeep(700, 150), 1000);
    setTimeout(async () => await playBeep(700, 150), 2000);
    // 1 beep alto (1200Hz) após os 3 beeps
    setTimeout(async () => await playBeep(1200, 300), 3000);
  }, [isMuted, playBeep]);

  // Sincronizar localExercises com exercises quando mudar
  useEffect(() => {
    setLocalExercises(exercises);
  }, [exercises]);

  // Salvamento automático quando o modal for fechado com treino concluído
  const handleModalClose = useCallback(async (open: boolean) => {
    // Se o modal está sendo fechado (open=false) e o treino foi concluído e ainda não foi salvo
    if (!open && isCompleted && !hasAutoSaved) {
      try {
        const response = await fetch('/api/workout-completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            workoutId,
            notes: completionNotes || null,
          }),
        });

        if (!response.ok) {
          throw new Error('Erro ao salvar conclusão automaticamente');
        }

        router.refresh();
        
        // Chamar callback para atualizar contador imediatamente
        if (onWorkoutComplete) {
          onWorkoutComplete();
        }
      } catch (error) {
        console.error('Erro no salvamento automático:', error);
        toast({
          title: 'Erro',
          description: 'Não foi possível salvar a conclusão do treino.',
          variant: 'destructive',
        });
      }
    }

    // Sempre chamar onOpenChange para fechar o modal
    onOpenChange(open);
  }, [isCompleted, hasAutoSaved, workoutId, completionNotes, onOpenChange, onWorkoutComplete, router, toast]);

  // Resetar timer quando abrir o diálogo
  useEffect(() => {
    if (open) {
      // Inicializar AudioContext assim que o modal abrir (após interação do usuário)
      ensureAudioContext().catch(console.error);
      
      setCurrentExerciseIndex(0);
      setCurrentRound(1);
      setIsPlaying(false);
      setIsCompleted(false);
      setIsFirstRoundOfTimeExercise(true);
      setHasPlayedWarningBeeps(false);
      setIsEditingOrder(false);
      setHasAutoSaved(false); // Resetar flag de salvamento automático
      
      // Mostrar timer de preparação APENAS no primeiro round do primeiro exercício, se for por tempo
      if (localExercises[0]?.executionType === "time") {
        setPhase("preparation");
        setTimeLeft(preparationTime); // Tempo de preparação configurável
        setIsPlaying(true); // Auto-iniciar preparação
      } else {
        setPhase("exercise");
        setTimeLeft(0);
      }
    }
  }, [open, localExercises, ensureAudioContext, preparationTime]);

  // Função para completar uma fase (exercício, descanso ou preparação)
  const handlePhaseComplete = useCallback(() => {
    if (phase === "preparation") {
      // Preparação concluída - iniciar exercício automaticamente
      setPhase("exercise");
      setTimeLeft(currentExercise.executionValue);
      setHasPlayedWarningBeeps(false);
      setIsPlaying(true); // Auto-iniciar
    } else if (phase === "exercise") {
      // Exercício concluído
      if (currentRound < currentExercise.rounds) {
        // Ainda há rounds restantes - aplicar descanso entre séries
        setIsFirstRoundOfTimeExercise(false);
        if (currentExercise.restTime > 0) {
          // Tem descanso - iniciar fase de descanso automático
          setPhase("rest");
          setTimeLeft(currentExercise.restTime);
          setHasPlayedWarningBeeps(false);
          setIsPlaying(true); // Auto-iniciar descanso
        } else {
          // Sem descanso - ir direto pro próximo round
          setCurrentRound(prev => prev + 1);
          if (currentExercise.executionType === "time") {
            setTimeLeft(currentExercise.executionValue);
            setHasPlayedWarningBeeps(false);
            setIsPlaying(true); // Auto-iniciar próximo round
          }
        }
      } else {
        // Todos os rounds concluídos - ir direto pro próximo exercício
        handleNextExercise();
      }
    } else if (phase === "rest") {
      // Descanso concluído
      if (currentRound >= currentExercise.rounds) {
        // Último round concluído - ir para o próximo exercício
        handleNextExercise();
      } else {
        // Descanso entre rounds - iniciar próximo round automaticamente
        setPhase("exercise");
        setCurrentRound(prev => prev + 1);
        if (currentExercise.executionType === "time") {
          setTimeLeft(currentExercise.executionValue);
          setHasPlayedWarningBeeps(false);
          setIsPlaying(true);
        } else {
          setIsPlaying(false);
        }
      }
    } else if (phase === "rest-between-exercises") {
      // Descanso entre exercícios concluído - avançar para o próximo exercício
      console.log('Descanso entre exercícios concluído, avançando para próximo exercício');
      const nextExercise = localExercises[currentExerciseIndex + 1];
      
      if (!nextExercise) {
        console.log('Erro: próximo exercício não encontrado');
        return;
      }

      setCurrentExerciseIndex(currentExerciseIndex + 1);
      setCurrentRound(1);
      setIsFirstRoundOfTimeExercise(false);

      console.log('Próximo exercício:', nextExercise.name, 'tipo:', nextExercise.executionType);

      // NÃO exibir preparação no meio do treino em hipótese alguma
      if (nextExercise?.executionType === "time") {
        setPhase("exercise");
        setTimeLeft(nextExercise.executionValue);
        setHasPlayedWarningBeeps(false);
        setIsPlaying(true); // Auto-iniciar
      } else {
        setPhase("exercise");
        setTimeLeft(0);
        setIsPlaying(false);
      }
    }
  }, [phase, currentRound, currentExercise]);


  // Timer countdown para exercícios por tempo, descanso e preparação
  useEffect(() => {
    if (!isPlaying || timeLeft <= 0) {
      return;
    }

    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          // Usar setTimeout para evitar problemas de closure
          setTimeout(() => handlePhaseComplete(), 0);
          return 0;
        }
        
        // Tocar beeps de aviso 3 segundos antes do fim (exercícios, descansos e preparação por tempo)
        if ((phase === "exercise" || phase === "rest" || phase === "rest-between-exercises" || phase === "preparation") && prev === 4 && !hasPlayedWarningBeeps) {
          playCountdownBeeps();
          setHasPlayedWarningBeeps(true);
        }
        
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isPlaying, timeLeft, handlePhaseComplete, phase, hasPlayedWarningBeeps, playCountdownBeeps]);

  const handleNextExercise = () => {
    if (currentExerciseIndex < totalExercises - 1) {
      const nextExercise = localExercises[currentExerciseIndex + 1];
      const previousExercise = localExercises[currentExerciseIndex];
      
      // Verificar se existe descanso entre exercícios configurado
      // Verificação mais rigorosa: valor deve existir, não ser null/undefined E ser maior que 0
      const restBetweenTime = restBetweenExercises && restBetweenExercises[currentExerciseIndex];
      const hasValidRest = typeof restBetweenTime === 'number' && !isNaN(restBetweenTime) && restBetweenTime > 0;
      
      console.log('handleNextExercise - Debug:', {
        currentExerciseIndex,
        restBetweenExercises,
        restBetweenTime,
        hasValidRest,
        typeOf: typeof restBetweenTime
      });
      
      if (hasValidRest) {
        // Existe descanso entre exercícios - entrar em fase de rest-between-exercises
        console.log('Iniciando descanso entre exercícios:', restBetweenTime);
        setPhase("rest-between-exercises");
        setTimeLeft(restBetweenTime);
        setHasPlayedWarningBeeps(false);
        setIsPlaying(true); // Auto-iniciar descanso
        
        // Não avançar o índice ainda - será feito quando este descanso terminar
      } else {
        // Não há descanso entre exercícios - avançar para o próximo exercício
        setCurrentExerciseIndex(currentExerciseIndex + 1);
        setCurrentRound(1);
        setIsFirstRoundOfTimeExercise(false); // Não é mais o primeiro round do primeiro exercício
        
        // Verificar se precisamos mostrar timer de preparação
        // Mostrar preparação se: próximo exercício é por tempo E exercício anterior foi por repetições
        const shouldShowPreparation = nextExercise.executionType === "time" && previousExercise.executionType === "reps";
        
        if (shouldShowPreparation) {
          // Mostrar timer de preparação antes de iniciar exercício por tempo
          setPhase("preparation");
          setTimeLeft(preparationTime);
          setHasPlayedWarningBeeps(false);
          setIsPlaying(true); // Auto-iniciar preparação
        } else if (nextExercise.executionType === "time") {
          // Exercício por tempo, mas não precisa de preparação (veio de outro exercício por tempo)
          setPhase("exercise");
          setTimeLeft(nextExercise.executionValue);
          setHasPlayedWarningBeeps(false);
          setIsPlaying(true); // Auto-iniciar
        } else {
          // Exercício por repetições
          setPhase("exercise");
          setTimeLeft(0);
          setIsPlaying(false);
        }
      }
    } else {
      // Treino concluído
      setIsCompleted(true);
      setPhase("completed");
      setIsPlaying(false);
    }
  };

  const handlePlayPause = async () => {
    // Inicializar AudioContext na primeira interação (necessário para dispositivos móveis)
    await ensureAudioContext();
    // Simplesmente pausar/despausar - sem beeps de início
    setIsPlaying(!isPlaying);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const getProgress = () => {
    if (phase === "preparation") {
      return ((preparationTime - timeLeft) / preparationTime) * 100;
    }
    if (phase === "rest-between-exercises") {
      const restBetweenTime = restBetweenExercises && restBetweenExercises[currentExerciseIndex];
      if (typeof restBetweenTime === 'number' && !isNaN(restBetweenTime) && restBetweenTime > 0) {
        const progress = ((restBetweenTime - timeLeft) / restBetweenTime) * 100;
        console.log('Progress rest-between-exercises:', { restBetweenTime, timeLeft, progress });
        return progress;
      }
      return 0;
    }
    if (currentExercise?.executionType !== "time" && phase !== "rest") return 0;
    const total = phase === "exercise" ? currentExercise.executionValue : currentExercise.restTime;
    return ((total - timeLeft) / total) * 100;
  };

  const getTotalProgress = () => {
    const totalRounds = exercises.reduce((acc, ex) => acc + ex.rounds, 0);
    const completedRounds = exercises.slice(0, currentExerciseIndex).reduce((acc, ex) => acc + ex.rounds, 0) + (currentRound - 1);
    return (completedRounds / totalRounds) * 100;
  };

  const handleSaveCompletion = async () => {
    setIsSavingCompletion(true);
    setHasAutoSaved(true); // Marcar como salvo para evitar salvamento duplicado

    try {
      const response = await fetch('/api/workout-completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          workoutId,
          notes: completionNotes || null,
        }),
      });

      if (!response.ok) {
        throw new Error('Erro ao salvar conclusão');
      }

      toast({
        title: 'Treino concluído!',
        description: 'Sua conclusão foi registrada com sucesso.',
      });

      router.refresh();
      
      // Chamar callback para atualizar contador imediatamente
      if (onWorkoutComplete) {
        onWorkoutComplete();
      }
      
      onOpenChange(false);
    } catch (error) {
      toast({
        title: 'Erro',
        description: 'Não foi possível salvar a conclusão do treino.',
        variant: 'destructive',
      });
      setHasAutoSaved(false); // Resetar em caso de erro
    } finally {
      setIsSavingCompletion(false);
    }
  };

  const handleSkipCompletion = () => {
    // O salvamento automático acontecerá ao fechar o modal
    handleModalClose(false);
  };

  // Função para lidar com o fim do drag
  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    
    if (!over || active.id === over.id) {
      return;
    }

    const oldIndex = localExercises.findIndex((ex) => ex.id === active.id);
    const newIndex = localExercises.findIndex((ex) => ex.id === over.id);

    const newExercises = arrayMove(localExercises, oldIndex, newIndex);
    
    // Atualizar ordem local
    const reorderedExercises = newExercises.map((ex, index) => ({
      ...ex,
      order: index,
    }));
    
    setLocalExercises(reorderedExercises);
    
    // Chamar callback se fornecido
    if (onExerciseOrderChange) {
      onExerciseOrderChange(reorderedExercises);
    }
  };

  const handleSaveOrder = () => {
    setIsEditingOrder(false);
    toast({
      title: "Ordem salva!",
      description: "A ordem dos exercícios foi atualizada",
    });
  };

  // Estado para controlar confirmação de saída (DEVE estar antes de qualquer return condicional)
  const [showExitConfirmation, setShowExitConfirmation] = useState(false);

  if (!currentExercise && !isCompleted) {
    return null;
  }

  const handleBackClick = () => {
    if (!isCompleted && isPlaying) {
      // Mostrar confirmação se o treino está em andamento
      setShowExitConfirmation(true);
    } else {
      // Sair diretamente se completou ou está pausado
      onOpenChange(false);
    }
  };

  const handleConfirmExit = () => {
    setShowExitConfirmation(false);
    onOpenChange(false);
  };

  const handleCancelExit = () => {
    setShowExitConfirmation(false);
  };

  // Conteúdo principal do timer (usado tanto no Dialog quanto na tela completa)
  const timerContent = (
    <>
      {/* Header minimalista com botão de voltar e controle de volume */}
      {!useDialog && (
        <div className="fixed top-0 left-0 right-0 bg-background/95 backdrop-blur-sm z-50 border-b">
          <div className="flex items-center justify-between px-4 py-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={handleBackClick}
              className="shrink-0"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            
            {/* Controle de volume com popover */}
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="shrink-0"
                  title="Controle de volume"
                >
                  {isMuted ? (
                    <VolumeX className="h-5 w-5" />
                  ) : (
                    <Volume2 className="h-5 w-5" />
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-64" align="end">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm font-medium">Volume dos Beeps</Label>
                    <span className="text-sm text-muted-foreground">{volume}%</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-8 w-8 shrink-0"
                      onClick={() => setVolume(Math.max(0, volume - 10))}
                    >
                      <Minus className="h-4 w-4" />
                    </Button>
                    <Slider
                      value={[volume]}
                      onValueChange={(value) => setVolume(value[0])}
                      max={100}
                      step={5}
                      className="flex-1"
                    />
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-8 w-8 shrink-0"
                      onClick={() => setVolume(Math.min(100, volume + 10))}
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full"
                    onClick={() => setIsMuted(!isMuted)}
                  >
                    {isMuted ? (
                      <>
                        <VolumeX className="h-4 w-4 mr-2" />
                        Desmutar
                      </>
                    ) : (
                      <>
                        <Volume2 className="h-4 w-4 mr-2" />
                        Mutar
                      </>
                    )}
                  </Button>
                </div>
              </PopoverContent>
            </Popover>
          </div>
        </div>
      )}
      
      {/* Modal de confirmação de saída */}
      {showExitConfirmation && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4">
          <div className="bg-background rounded-lg p-6 max-w-sm w-full space-y-4">
            <h3 className="text-lg font-semibold">Sair do treino?</h3>
            <p className="text-sm text-muted-foreground">
              O treino está em andamento. Tem certeza que deseja sair?
            </p>
            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={handleCancelExit}
                className="flex-1"
              >
                Cancelar
              </Button>
              <Button
                variant="destructive"
                onClick={handleConfirmExit}
                className="flex-1"
              >
                Sair
              </Button>
            </div>
          </div>
        </div>
      )}
      
      <div className={useDialog ? "" : "h-screen flex flex-col overflow-hidden"}>

        {/* Remover modo de edição de ordem no modo imersivo */}
        {isCompleted ? (
          <div className={useDialog ? "flex flex-col items-center justify-center py-8 space-y-6" : "flex flex-col h-full justify-between py-6 px-4 pt-20"}>
            <div className="flex flex-col items-center justify-center flex-1 space-y-4">
              <CheckCircle2 className="h-20 w-20 text-green-500" />
              <h2 className="text-2xl font-bold text-center">Treino Concluído! ✅</h2>
              <p className="text-sm text-muted-foreground text-center">
                Parabéns! Você completou todos os exercícios.
              </p>
            </div>
            
            <div className="w-full space-y-3 flex-shrink-0">
              <div className="space-y-2">
                <Label htmlFor="completion-notes" className="text-sm">Observações (opcional)</Label>
                <Textarea
                  id="completion-notes"
                  placeholder="Como foi o treino?"
                  value={completionNotes}
                  onChange={(e) => setCompletionNotes(e.target.value)}
                  rows={3}
                  className="resize-none text-sm"
                />
              </div>

              <div className="flex gap-3">
                <Button 
                  onClick={handleSaveCompletion} 
                  disabled={isSavingCompletion}
                  className="flex-1"
                  size="lg"
                >
                  {isSavingCompletion ? 'Salvando...' : 'Salvar'}
                </Button>
                <Button 
                  onClick={handleSkipCompletion} 
                  variant="outline"
                  disabled={isSavingCompletion}
                  size="lg"
                >
                  Fechar
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <div className={useDialog ? "flex flex-col h-full justify-between py-4 px-4" : "flex flex-col h-full justify-between py-4 px-4 pt-20"}>
            {/* Cabeçalho - Nome do exercício e progresso */}
            <div className="space-y-3 flex-shrink-0">
              <div className="flex items-center justify-between gap-2">
                <div className="flex-1 min-w-0">
                  {phase === "rest-between-exercises" && nextExercise ? (
                    <>
                      <h3 className="text-2xl font-bold leading-tight truncate">Descanso entre Exercícios</h3>
                      <p className="text-sm text-muted-foreground mt-1">
                        Exercício {currentExerciseIndex + 1} ➜ {currentExerciseIndex + 2}
                      </p>
                    </>
                  ) : (
                    <>
                      <h3 className="text-2xl font-bold leading-tight truncate">{currentExercise.name}</h3>
                      <p className="text-sm text-muted-foreground mt-1">
                        Exercício {currentExerciseIndex + 1}/{totalExercises} • Round {currentRound}/{currentExercise.rounds}
                      </p>
                    </>
                  )}
                </div>
                {(phase === "rest" || phase === "rest-between-exercises") && (
                  <span className="px-3 py-1.5 bg-red-500/10 text-red-500 rounded-full text-xs font-medium shrink-0">
                    Descanso
                  </span>
                )}
                {phase === "preparation" && (
                  <span className="px-3 py-1.5 bg-orange-500/10 text-orange-500 rounded-full text-xs font-medium shrink-0">
                    Preparação
                  </span>
                )}
              </div>
              <Progress value={getTotalProgress()} className="h-2" />
            </div>

            {/* Descrição do exercício, texto de preparação ou próximo exercício no descanso */}
            {phase === "preparation" ? (
              <div className="flex-shrink-0 bg-orange-500/10 rounded-lg p-4 mt-4">
                <p className="text-sm text-orange-600 dark:text-orange-400 font-medium text-center leading-relaxed">
                  🏃 Prepare-se para o próximo exercício: {currentExercise.name}
                </p>
              </div>
            ) : phase === "rest-between-exercises" && nextExercise ? (
              <div className="flex-shrink-0 bg-red-500/10 rounded-lg p-4 mt-4">
                <p className="text-sm text-red-600 dark:text-red-400 font-medium text-center leading-relaxed">
                  ⏭️ Próximo exercício: {nextExercise.name}
                </p>
              </div>
            ) : phase === "rest" && currentRound >= currentExercise.rounds && nextExercise ? (
              <div className="flex-shrink-0 bg-red-500/10 rounded-lg p-4 mt-4">
                <p className="text-sm text-red-600 dark:text-red-400 font-medium text-center leading-relaxed">
                  ⏭️ Próximo exercício: {nextExercise.name}
                </p>
              </div>
            ) : currentExercise.description && phase !== "rest" && phase !== "rest-between-exercises" ? (
              <div className="flex-shrink-0 bg-muted/30 rounded-lg p-4 mt-4 max-h-24 overflow-y-auto">
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {currentExercise.description}
                </p>
              </div>
            ) : null}

            {/* Área central - Timer/Repetições */}
            <div className="flex-1 flex items-center justify-center min-h-0 py-2">
              {(currentExercise.executionType === "time" || phase === "rest" || phase === "rest-between-exercises" || phase === "preparation") ? (
                <div className="relative w-52 h-52 flex-shrink-0">
                  <svg className="w-full h-full -rotate-90">
                    <circle
                      cx="104"
                      cy="104"
                      r="96"
                      stroke="currentColor"
                      strokeWidth="8"
                      fill="none"
                      className="text-muted"
                    />
                    <circle
                      cx="104"
                      cy="104"
                      r="96"
                      stroke="currentColor"
                      strokeWidth="8"
                      fill="none"
                      strokeDasharray={`${2 * Math.PI * 96}`}
                      strokeDashoffset={`${2 * Math.PI * 96 * (1 - getProgress() / 100)}`}
                      className={
                        (phase === "rest" || phase === "rest-between-exercises") ? "text-red-500" : 
                        phase === "preparation" ? "text-orange-500" : 
                        "text-primary"
                      }
                      style={{ transition: "stroke-dashoffset 1s linear" }}
                      strokeLinecap="round"
                    />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-5xl font-bold">{formatTime(timeLeft)}</span>
                  </div>
                </div>
              ) : (
                <div className="text-center">
                  <p className="text-sm text-muted-foreground mb-2">Execute</p>
                  <p className="text-7xl font-bold">{currentExercise.executionValue}</p>
                  <p className="text-sm text-muted-foreground mt-2">repetições</p>
                </div>
              )}
            </div>

            {/* Controles - fixos no bottom */}
            <div className="flex items-center justify-center gap-3 flex-shrink-0 pb-2 px-4">
              {phase === "preparation" ? (
                <>
                  <Button
                    onClick={handlePlayPause}
                    size="lg"
                    className="flex-1 max-w-[160px] h-14 text-base gap-2"
                  >
                    {isPlaying ? (
                      <>
                        <Pause className="h-6 w-6" />
                        <span>Pausar</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-6 w-6" />
                        <span>Iniciar</span>
                      </>
                    )}
                  </Button>
                  <Button
                    onClick={handlePhaseComplete}
                    variant="outline"
                    size="lg"
                    className="flex-1 max-w-[160px] h-14 text-base gap-2"
                  >
                    <SkipForward className="h-6 w-6" />
                    <span>Pular</span>
                  </Button>
                </>
              ) : currentExercise.executionType === "time" ? (
                <>
                  <Button
                    onClick={handlePlayPause}
                    size="lg"
                    className="flex-1 max-w-[160px] h-14 text-base gap-2"
                  >
                    {isPlaying ? (
                      <>
                        <Pause className="h-6 w-6" />
                        <span>Pausar</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-6 w-6" />
                        <span>Continuar</span>
                      </>
                    )}
                  </Button>
                  <Button
                    onClick={handlePhaseComplete}
                    variant="outline"
                    size="lg"
                    className="flex-1 max-w-[160px] h-14 text-base gap-2"
                  >
                    <SkipForward className="h-6 w-6" />
                    <span>Pular</span>
                  </Button>
                </>
              ) : phase === "rest" || phase === "rest-between-exercises" ? (
                <>
                  <Button
                    onClick={handlePlayPause}
                    size="lg"
                    className="flex-1 max-w-[160px] h-14 text-base gap-2"
                  >
                    {isPlaying ? (
                      <>
                        <Pause className="h-6 w-6" />
                        <span>Pausar</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-6 w-6" />
                        <span>Continuar</span>
                      </>
                    )}
                  </Button>
                  <Button
                    onClick={handlePhaseComplete}
                    variant="outline"
                    size="lg"
                    className="flex-1 max-w-[160px] h-14 text-base gap-2"
                  >
                    <SkipForward className="h-6 w-6" />
                    <span>Pular</span>
                  </Button>
                </>
              ) : (
                <Button
                  onClick={() => {
                    if (currentRound < currentExercise.rounds) {
                      if (currentExercise.restTime > 0) {
                        setPhase("rest");
                        setTimeLeft(currentExercise.restTime);
                        setIsPlaying(true);
                      } else {
                        setCurrentRound(currentRound + 1);
                      }
                    } else {
                      handleNextExercise();
                    }
                  }}
                  size="lg"
                  className="w-full max-w-xs h-14 text-base gap-2"
                >
                  <SkipForward className="h-6 w-6" />
                  <span>{currentRound < currentExercise.rounds ? "Próximo" : "Avançar"}</span>
                </Button>
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );

  // Se useDialog for false, retorna conteúdo diretamente (tela completa)
  if (!useDialog) {
    return open ? timerContent : null;
  }

  // Se useDialog for true, retorna com Dialog (modal)
  return (
    <Dialog open={open} onOpenChange={handleModalClose}>
      <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-2xl">
        {timerContent}
      </DialogContent>
    </Dialog>
  );
}
