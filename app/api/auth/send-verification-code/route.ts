
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { sendVerificationCode } from '@/lib/email';

// Função para gerar código de 6 dígitos
function generateCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export async function POST(req: Request) {
  try {
    const { email, type } = await req.json();

    if (!email || !type) {
      return NextResponse.json(
        { error: 'Email e tipo são obrigatórios' },
        { status: 400 }
      );
    }

    // Validar tipo
    const validTypes = ['signup', 'change_email', 'change_password'];
    if (!validTypes.includes(type)) {
      return NextResponse.json(
        { error: 'Tipo inválido' },
        { status: 400 }
      );
    }

    // Se for signup, verificar se o email já existe
    if (type === 'signup') {
      const existingUser = await prisma.user.findUnique({
        where: { email },
      });

      if (existingUser) {
        return NextResponse.json(
          { error: 'Este email já está cadastrado' },
          { status: 400 }
        );
      }
    }

    // Limpar códigos antigos expirados ou já usados
    await prisma.verificationCode.deleteMany({
      where: {
        OR: [
          { expires: { lt: new Date() } },
          { used: true }
        ]
      }
    });

    // Limpar código anterior do mesmo email e tipo (para evitar spam)
    await prisma.verificationCode.deleteMany({
      where: {
        email,
        type,
      }
    });

    // Gerar novo código
    const code = generateCode();
    const expires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutos

    // Salvar código no banco
    await prisma.verificationCode.create({
      data: {
        email,
        code,
        type,
        expires,
      }
    });

    // Enviar email
    await sendVerificationCode(email, code, type as 'signup' | 'change_email' | 'change_password');

    return NextResponse.json({
      success: true,
      message: 'Código de verificação enviado com sucesso',
    });

  } catch (error) {
    console.error('Erro ao enviar código:', error);
    return NextResponse.json(
      { error: 'Erro ao enviar código de verificação' },
      { status: 500 }
    );
  }
}
