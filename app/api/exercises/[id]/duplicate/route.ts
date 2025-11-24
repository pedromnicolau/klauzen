
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/db';

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
    });

    if (!user) {
      return NextResponse.json({ error: 'Usuário não encontrado' }, { status: 404 });
    }

    // Buscar exercício original
    const originalExercise = await prisma.exercise.findUnique({
      where: { id: params.id },
      include: { workout: true },
    });

    if (!originalExercise) {
      return NextResponse.json({ error: 'Exercício não encontrado' }, { status: 404 });
    }

    // Verificar se o usuário é dono do treino
    if (originalExercise.workout.userId !== user.id) {
      return NextResponse.json({ error: 'Sem permissão' }, { status: 403 });
    }

    // Buscar o maior order do treino para adicionar no final
    const maxOrder = await prisma.exercise.aggregate({
      where: { workoutId: originalExercise.workoutId },
      _max: { order: true },
    });

    const newOrder = (maxOrder._max.order || 0) + 1;

    // Criar cópia do exercício
    const duplicatedExercise = await prisma.exercise.create({
      data: {
        workoutId: originalExercise.workoutId,
        name: `${originalExercise.name} (cópia)`,
        description: originalExercise.description,
        rounds: originalExercise.rounds,
        executionType: originalExercise.executionType,
        executionValue: originalExercise.executionValue,
        restTime: originalExercise.restTime,
        order: newOrder,
        imageUrl: originalExercise.imageUrl,
      },
    });

    return NextResponse.json(duplicatedExercise);
  } catch (error) {
    console.error('Erro ao duplicar exercício:', error);
    return NextResponse.json(
      { error: 'Erro ao duplicar exercício' },
      { status: 500 }
    );
  }
}
