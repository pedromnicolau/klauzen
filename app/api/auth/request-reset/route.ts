
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { sendPasswordResetEmail } from '@/lib/email';
import crypto from 'crypto';

export async function POST(req: NextRequest) {
  try {
    const { email } = await req.json();

    if (!email) {
      return NextResponse.json(
        { error: 'Email é obrigatório' },
        { status: 400 }
      );
    }

    // Validar formato do email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { error: 'Email inválido' },
        { status: 400 }
      );
    }

    // Buscar usuário
    const user = await prisma.user.findUnique({
      where: { email },
    });

    // Por segurança, sempre retornar sucesso mesmo se o email não existir
    if (!user) {
      return NextResponse.json({
        message: 'Se o email existir, você receberá instruções para redefinir sua senha.',
      });
    }

    // Verificar se o usuário tem senha (não é conta social)
    if (!user.password) {
      return NextResponse.json({
        message: 'Esta conta está vinculada a um provedor social. Use o login social para acessar.',
      });
    }

    // Invalidar tokens anteriores não utilizados
    await prisma.passwordResetToken.updateMany({
      where: {
        email,
        used: false,
        expires: { gt: new Date() },
      },
      data: { used: true },
    });

    // Gerar token único
    const token = crypto.randomBytes(32).toString('hex');
    
    // Token válido por 1 hora
    const expires = new Date();
    expires.setHours(expires.getHours() + 1);

    // Criar registro do token
    await prisma.passwordResetToken.create({
      data: {
        email,
        token,
        expires,
      },
    });

    // Enviar email
    await sendPasswordResetEmail(email, token);

    return NextResponse.json({
      message: 'Se o email existir, você receberá instruções para redefinir sua senha.',
    });
  } catch (error) {
    console.error('Erro ao solicitar redefinição de senha:', error);
    return NextResponse.json(
      { error: 'Erro ao processar solicitação' },
      { status: 500 }
    );
  }
}
