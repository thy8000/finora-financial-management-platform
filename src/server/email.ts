import "server-only";

import { Resend } from "resend";

import { env } from "@/config/env";
import { logger } from "@/lib/logger";

type SendEmailInput = {
  to: string;
  subject: string;
  html: string;
  text: string;
};

type SendEmailResult = {
  sent: boolean;
};

/**
 * Em desenvolvimento, sem RESEND_API_KEY, o e-mail não é enviado.
 * O chamador pode exibir o link no console para permitir testar o fluxo.
 */
export async function sendEmail({
  to,
  subject,
  html,
  text,
}: SendEmailInput): Promise<SendEmailResult> {
  if (!env.RESEND_API_KEY) {
    console.info(`[email] RESEND_API_KEY ausente — "${subject}" para ${to}`);
    return { sent: false };
  }

  const resend = new Resend(env.RESEND_API_KEY);
  const { error } = await resend.emails.send({
    from: env.EMAIL_FROM ?? "Finora <nao-responda@finora.app>",
    to,
    subject,
    html,
    text,
  });

  if (error) {
    logger.error("email.send.failed", {
      event: "email.send",
      error: error.name,
    });
    return { sent: false };
  }

  return { sent: true };
}

export function verificationEmail(name: string, url: string) {
  return {
    subject: "Confirme seu e-mail no Finora",
    text: `Olá, ${name}!\n\nConfirme seu e-mail acessando: ${url}\n\nO link expira em 24 horas.`,
    html: emailLayout(
      "Confirme seu e-mail",
      `Olá, ${name}! Falta pouco para começar a organizar a vida financeira do seu negócio.`,
      "Confirmar e-mail",
      url,
      "O link expira em 24 horas. Se você não criou uma conta, ignore esta mensagem.",
    ),
  };
}

export function passwordResetEmail(name: string, url: string) {
  return {
    subject: "Redefinição de senha do Finora",
    text: `Olá, ${name}!\n\nRedefina sua senha acessando: ${url}\n\nO link expira em 1 hora e só pode ser usado uma vez.`,
    html: emailLayout(
      "Redefinir senha",
      `Olá, ${name}! Recebemos um pedido para redefinir sua senha.`,
      "Criar nova senha",
      url,
      "O link expira em 1 hora. Se você não fez esse pedido, ignore esta mensagem.",
    ),
  };
}

export function invitationEmail(
  organizationName: string,
  inviterName: string,
  url: string,
) {
  return {
    subject: `Convite para ${organizationName} no Finora`,
    text: `${inviterName} convidou você para participar de ${organizationName} no Finora.\n\nAceite o convite: ${url}\n\nO link expira em 7 dias.`,
    html: emailLayout(
      "Você recebeu um convite",
      `${inviterName} convidou você para participar de <strong>${organizationName}</strong> no Finora.`,
      "Aceitar convite",
      url,
      "O link expira em 7 dias.",
    ),
  };
}

function emailLayout(
  title: string,
  intro: string,
  buttonLabel: string,
  url: string,
  footer: string,
) {
  return `<!doctype html>
<html lang="pt-BR">
  <body style="margin:0;padding:24px;background:#f6f7f6;font-family:Arial,sans-serif;color:#17201c;">
    <div style="max-width:520px;margin:0 auto;background:#ffffff;border:1px solid #e5e7e5;border-radius:16px;padding:32px;">
      <p style="margin:0 0 24px;font-size:18px;font-weight:700;color:#0f8a6b;">Finora</p>
      <h1 style="margin:0 0 16px;font-size:24px;">${title}</h1>
      <p style="margin:0 0 24px;line-height:1.6;color:#4b5563;">${intro}</p>
      <a href="${url}" style="display:inline-block;background:#0f8a6b;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:8px;font-weight:600;">${buttonLabel}</a>
      <p style="margin:24px 0 0;font-size:13px;line-height:1.6;color:#6b7280;">${footer}</p>
      <p style="margin:16px 0 0;font-size:12px;line-height:1.6;color:#9ca3af;word-break:break-all;">${url}</p>
    </div>
  </body>
</html>`;
}
