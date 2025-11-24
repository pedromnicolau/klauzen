
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/db';

export async function POST(req: NextRequest) {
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

    const { workoutId, name, rounds, executionType, executionValue, restTime, order, imageUrl, description } = await req.json();

    // Verificar se o treino pertence ao usuário
    const workout = await prisma.workout.findUnique({
      where: { id: workoutId },
    });

    if (!workout || workout.userId !== user.id) {
      return NextResponse.json({ error: 'Treino não encontrado' }, { status: 404 });
    }

    const exercise = await prisma.exercise.create({
      data: {
        workoutId,
        name,
        rounds: rounds || 1,
        executionType,
        executionValue,
        restTime,
        order: order || 0,
        imageUrl,
        description,
      },
    });

    return NextResponse.json(exercise);
  } catch (error) {
    console.error('Erro ao criar exercício:', error);
    return NextResponse.json(
      { error: 'Erro ao criar exercício' },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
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

    const { searchParams } = new URL(req.url);
    const workoutId = searchParams.get('workoutId');

    if (!workoutId) {
      return NextResponse.json({ error: 'workoutId é obrigatório' }, { status: 400 });
    }

    // Verificar se o treino pertence ao usuário
    const workout = await prisma.workout.findUnique({
      where: { id: workoutId },
    });

    if (!workout || workout.userId !== user.id) {
      return NextResponse.json({ error: 'Treino não encontrado' }, { status: 404 });
    }

    const exercises = await prisma.exercise.findMany({
      where: { workoutId },
      orderBy: { order: 'asc' },
    });

    return NextResponse.json(exercises);
  } catch (error) {
    console.error('Erro ao listar exercícios:', error);
    return NextResponse.json(
      { error: 'Erro ao listar exercícios' },
      { status: 500 }
    );
  }
}
