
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

    // Buscar meal item original com foods
    const originalMealItem = await prisma.mealItem.findUnique({
      where: { id: params.id },
      include: { 
        meal: true,
        foods: true,
      },
    });

    if (!originalMealItem) {
      return NextResponse.json({ error: 'Refeição não encontrada' }, { status: 404 });
    }

    // Verificar se o usuário é dono da dieta
    if (originalMealItem.meal.userId !== user.id) {
      return NextResponse.json({ error: 'Sem permissão' }, { status: 403 });
    }

    // Buscar o maior order da dieta para adicionar no final
    const maxOrder = await prisma.mealItem.aggregate({
      where: { mealId: originalMealItem.mealId },
      _max: { order: true },
    });

    const newOrder = (maxOrder._max.order || 0) + 1;

    // Criar cópia do meal item com foods
    const duplicatedMealItem = await prisma.mealItem.create({
      data: {
        mealId: originalMealItem.mealId,
        name: `${originalMealItem.name} (cópia)`,
        order: newOrder,
        foods: {
          create: originalMealItem.foods.map((food: any) => ({
            name: food.name,
            quantity: food.quantity,
            unit: food.unit,
            calories: food.calories,
            protein: food.protein,
            carbs: food.carbs,
            fats: food.fats,
          })),
        },
      },
      include: {
        foods: true,
      },
    });

    return NextResponse.json(duplicatedMealItem);
  } catch (error) {
    console.error('Erro ao duplicar refeição:', error);
    return NextResponse.json(
      { error: 'Erro ao duplicar refeição' },
      { status: 500 }
    );
  }
}
