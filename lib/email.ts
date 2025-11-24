import { Resend } from 'resend';

// Lazy initialization do Resend
let resendInstance: Resend | null = null;

function getResendClient() {
  if (!resendInstance && process.env.RESEND_API_KEY) {
    resendInstance = new Resend(process.env.RESEND_API_KEY);
  }
  return resendInstance;
}

// Função auxiliar para enviar email
async function sendEmail(to: string, subject: string, html: string) {
  // Verifica se a API key está configurada
  if (!process.env.RESEND_API_KEY) {
    // Modo desenvolvimento - apenas loga no console
    console.log('='.repeat(80));
    console.log(`⚠️ RESEND_API_KEY não configurada. Modo desenvolvimento ativado.`);
    console.log('='.repeat(80));
    console.log(`Para: ${to}`);
    console.log(`Assunto: ${subject}`);
    console.log(`Conteúdo HTML:`);
    console.log(html);
    console.log('='.repeat(80));
    return { success: true, devMode: true };
  }

  try {
    const resend = getResendClient();
    if (!resend) {
      throw new Error('Resend client not initialized');
    }

    const { data, error } = await resend.emails.send({
      from: process.env.EMAIL_FROM || 'Klauzen.IA <onboarding@resend.dev>',
      to: [to],
      subject,
      html,
    });

    if (error) {
      console.error('❌ Erro ao enviar email:', error);
      throw new Error(`Falha ao enviar email: ${error.message}`);
    }

    console.log('✅ Email enviado com sucesso:', data?.id);
    return { success: true, messageId: data?.id };
  } catch (error) {
    console.error('❌ Erro ao enviar email:', error);
    throw new Error(`Falha ao enviar email: ${error instanceof Error ? error.message : 'Erro desconhecido'}`);
  }
}

// Função para enviar código de verificação
export async function sendVerificationCode(email: string, code: string, type: 'signup' | 'change_email' | 'change_password') {
  const titles = {
    signup: 'Verificação de Email - Klauzen.IA',
    change_email: 'Confirmação de Mudança de Email - Klauzen.IA',
    change_password: 'Confirmação de Mudança de Senha - Klauzen.IA',
  };

  const messages = {
    signup: 'Use o código abaixo para confirmar seu email e completar o cadastro na Klauzen.IA:',
    change_email: 'Use o código abaixo para confirmar a mudança de email na sua conta Klauzen.IA:',
    change_password: 'Use o código abaixo para confirmar a mudança de senha na sua conta Klauzen.IA:',
  };

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #3B82F6 0%, #2563EB 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
          .content { background: #f9fafb; padding: 30px; border-radius: 0 0 10px 10px; }
          .code-box { background: white; border: 2px solid #3B82F6; border-radius: 8px; padding: 20px; text-align: center; margin: 20px 0; }
          .code { font-size: 32px; font-weight: bold; letter-spacing: 5px; color: #3B82F6; }
          .warning { color: #dc2626; font-size: 14px; margin-top: 20px; }
          .footer { text-align: center; color: #6b7280; font-size: 12px; margin-top: 20px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Klauzen.IA</h1>
            <p>Transformação Pessoal Inteligente</p>
          </div>
          <div class="content">
            <p>${messages[type]}</p>
            
            <div class="code-box">
              <div class="code">${code}</div>
            </div>
            
            <p>Este código é válido por <strong>10 minutos</strong>.</p>
            
            <div class="warning">
              ⚠️ Se você não solicitou este código, ignore este email. Sua conta permanece segura.
            </div>
          </div>
          <div class="footer">
            <p>Este é um email automático, por favor não responda.</p>
            <p>&copy; 2025 Klauzen.IA - Todos os direitos reservados</p>
          </div>
        </div>
      </body>
    </html>
  `;

  return await sendEmail(email, titles[type], html);
}

// Função para enviar email de redefinição de senha
export async function sendPasswordResetEmail(email: string, token: string) {
  const resetUrl = `${process.env.NEXTAUTH_URL}/auth/reset-password?token=${token}`;
  
  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #3B82F6 0%, #2563EB 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
          .content { background: #f9fafb; padding: 30px; border-radius: 0 0 10px 10px; }
          .button { display: inline-block; background: #3B82F6; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; margin: 20px 0; }
          .warning { color: #dc2626; font-size: 14px; margin-top: 20px; }
          .footer { text-align: center; color: #6b7280; font-size: 12px; margin-top: 20px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Klauzen.IA</h1>
            <p>Redefinição de Senha</p>
          </div>
          <div class="content">
            <p>Você solicitou a redefinição de senha da sua conta Klauzen.IA.</p>
            
            <p>Clique no botão abaixo para redefinir sua senha:</p>
            
            <div style="text-align: center;">
              <a href="${resetUrl}" class="button">Redefinir Senha</a>
            </div>
            
            <p>Ou copie e cole o link abaixo no seu navegador:</p>
            <p style="word-break: break-all; color: #3B82F6;">${resetUrl}</p>
            
            <p>Este link é válido por <strong>1 hora</strong>.</p>
            
            <div class="warning">
              ⚠️ Se você não solicitou esta redefinição, ignore este email. Sua senha permanece segura.
            </div>
          </div>
          <div class="footer">
            <p>Este é um email automático, por favor não responda.</p>
            <p>&copy; 2025 Klauzen.IA - Todos os direitos reservados</p>
          </div>
        </div>
      </body>
    </html>
  `;

  return await sendEmail(email, 'Redefinição de Senha - Klauzen.IA', html);
}
