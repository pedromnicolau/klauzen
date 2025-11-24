
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/db';

export async function PUT(
  req: NextRequest,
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

    const exerciseId = params.id;
    const { name, rounds, executionType, executionValue, restTime, order, imageUrl, description } = await req.json();

    // Verificar se o exercício pertence ao usuário
    const exercise = await prisma.exercise.findUnique({
      where: { id: exerciseId },
      include: { workout: true },
    });

    if (!exercise || exercise.workout.userId !== user.id) {
      return NextResponse.json({ error: 'Exercício não encontrado' }, { status: 404 });
    }

    const updatedExercise = await prisma.exercise.update({
      where: { id: exerciseId },
      data: {
        name,
        rounds,
        executionType,
        executionValue,
        restTime,
        order,
        imageUrl,
        description,
      },
    });

    return NextResponse.json(updatedExercise);
  } catch (error) {
    console.error('Erro ao atualizar exercício:', error);
    return NextResponse.json(
      { error: 'Erro ao atualizar exercício' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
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

    const exerciseId = params.id;

    // Verificar se o exercício pertence ao usuário
    const exercise = await prisma.exercise.findUnique({
      where: { id: exerciseId },
      include: { workout: true },
    });

    if (!exercise || exercise.workout.userId !== user.id) {
      return NextResponse.json({ error: 'Exercício não encontrado' }, { status: 404 });
    }

    await prisma.exercise.delete({
      where: { id: exerciseId },
    });

    return NextResponse.json({ message: 'Exercício deletado com sucesso' });
  } catch (error) {
    console.error('Erro ao deletar exercício:', error);
    return NextResponse.json(
      { error: 'Erro ao deletar exercício' },
      { status: 500 }
    );
  }
}
