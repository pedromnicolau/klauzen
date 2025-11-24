
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/db';
import bcrypt from 'bcryptjs';

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.email) {
      return NextResponse.json(
        { error: 'Não autorizado' },
        { status: 401 }
      );
    }

    const { newEmail, password, verificationCode } = await req.json();

    if (!newEmail || !password) {
      return NextResponse.json(
        { error: 'Email e senha são obrigatórios' },
        { status: 400 }
      );
    }

    if (!verificationCode) {
      return NextResponse.json(
        { error: 'Código de verificação é obrigatório' },
        { status: 400 }
      );
    }

    // Validar formato do email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(newEmail)) {
      return NextResponse.json(
        { error: 'Email inválido' },
        { status: 400 }
      );
    }

    // Verificar código de verificação
    const validCode = await prisma.verificationCode.findFirst({
      where: {
        email: newEmail,
        code: verificationCode,
        type: 'change_email',
        used: false,
        expires: { gt: new Date() }
      }
    });

    if (!validCode) {
      return NextResponse.json(
        { error: 'Código de verificação inválido ou expirado' },
        { status: 400 }
      );
    }

    // Buscar usuário atual
    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
    });

    if (!user || !user.password) {
      return NextResponse.json(
        { error: 'Usuário não encontrado' },
        { status: 404 }
      );
    }

    // Verificar senha atual
    const isPasswordValid = await bcrypt.compare(password, user.password);
    
    if (!isPasswordValid) {
      return NextResponse.json(
        { error: 'Senha incorreta' },
        { status: 401 }
      );
    }

    // Verificar se o novo email já está em uso
    const existingUser = await prisma.user.findUnique({
      where: { email: newEmail },
    });

    if (existingUser) {
      return NextResponse.json(
        { error: 'Este email já está em uso' },
        { status: 400 }
      );
    }

    // Atualizar email
    await prisma.user.update({
      where: { id: user.id },
      data: { email: newEmail },
    });

    // Marcar código como usado
    await prisma.verificationCode.update({
      where: { id: validCode.id },
      data: { used: true }
    });

    return NextResponse.json({
      message: 'Email alterado com sucesso! Por favor, faça login novamente.',
    });
  } catch (error) {
    console.error('Erro ao alterar email:', error);
    return NextResponse.json(
      { error: 'Erro ao alterar email' },
      { status: 500 }
    );
  }
}
