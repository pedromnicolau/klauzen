
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function POST(req: Request) {
  try {
    const { email, code, type } = await req.json();

    if (!email || !code || !type) {
      return NextResponse.json(
        { error: 'Email, código e tipo são obrigatórios' },
        { status: 400 }
      );
    }

    // Buscar código no banco
    const verificationCode = await prisma.verificationCode.findFirst({
      where: {
        email,
        code,
        type,
        used: false,
        expires: { gt: new Date() }
      }
    });

    if (!verificationCode) {
      return NextResponse.json(
        { error: 'Código inválido ou expirado' },
        { status: 400 }
      );
    }

    // Marcar código como usado
    await prisma.verificationCode.update({
      where: { id: verificationCode.id },
      data: { used: true }
    });

    return NextResponse.json({
      success: true,
      message: 'Código verificado com sucesso',
    });

  } catch (error) {
    console.error('Erro ao verificar código:', error);
    return NextResponse.json(
      { error: 'Erro ao verificar código' },
      { status: 500 }
    );
  }
}
