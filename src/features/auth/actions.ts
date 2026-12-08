"use server";

import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { z } from "zod";

import { auth, signIn, signOut } from "@/auth";
import { env } from "@/config/env";
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from "@/features/auth/schemas";
import { hashPassword } from "@/lib/password";
import { prisma } from "@/lib/prisma";
import { generateToken, hashToken } from "@/lib/tokens";
import {
  passwordResetEmail,
  sendEmail,
  verificationEmail,
} from "@/server/email";
import { checkRateLimit } from "@/server/rate-limit";
import { getActiveOrganization } from "@/server/organizations/active";
import { initialActionState, type ActionState } from "@/types/actions";

const HOUR = 60 * 60 * 1000;

function toFieldErrors(error: z.ZodError): Record<string, string[]> {
  const flat = z.flattenError(error);

  return Object.fromEntries(
    Object.entries(flat.fieldErrors).filter(
      (entry): entry is [string, string[]] =>
        Array.isArray(entry[1]) && entry[1].length > 0,
    ),
  );
}

function safeRedirectPath(value: FormDataEntryValue | null): string {
  if (
    typeof value === "string" &&
    value.startsWith("/") &&
    !value.startsWith("//")
  ) {
    return value;
  }

  return "/dashboard";
}

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: string }).code === "P2002"
  );
}

export async function registerAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = registerSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return {
      status: "error",
      message: "Confira os campos destacados.",
      fieldErrors: toFieldErrors(parsed.error),
    };
  }

  const { name, email, password } = parsed.data;
  const rateLimit = checkRateLimit(`register:${email}`, {
    limit: 5,
    windowMs: HOUR,
  });

  if (!rateLimit.allowed) {
    return {
      status: "error",
      message: "Muitas tentativas. Aguarde alguns minutos e tente novamente.",
    };
  }

  const existingUser = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });

  if (existingUser) {
    return {
      status: "error",
      fieldErrors: { email: ["Este e-mail já está cadastrado."] },
    };
  }

  const passwordHash = await hashPassword(password);

  let user: { id: string };

  try {
    user = await prisma.user.create({
      data: { name, email, passwordHash },
      select: { id: true },
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return {
        status: "error",
        fieldErrors: { email: ["Este e-mail já está cadastrado."] },
      };
    }

    throw error;
  }

  const token = generateToken();
  const verificationUrl = new URL(
    "/api/auth/verify-email",
    env.NEXT_PUBLIC_APP_URL,
  );
  verificationUrl.searchParams.set("token", token);

  await prisma.authToken.create({
    data: {
      userId: user.id,
      type: "EMAIL_VERIFICATION",
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + 24 * HOUR),
    },
  });

  const content = verificationEmail(name, verificationUrl.toString());
  const { sent } = await sendEmail({ to: email, ...content });

  if (!sent) {
    console.info(`[auth] Link de verificação: ${verificationUrl.toString()}`);
  }

  redirect("/login?registered=1");
}

export async function loginAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return {
      status: "error",
      message: "Informe e-mail e senha válidos.",
      fieldErrors: toFieldErrors(parsed.error),
    };
  }

  const { email, password } = parsed.data;
  const rateLimit = checkRateLimit(`login:${email}`, {
    limit: 5,
    windowMs: 15 * 60 * 1000,
  });

  if (!rateLimit.allowed) {
    return {
      status: "error",
      message:
        "Muitas tentativas de login. Aguarde alguns minutos e tente novamente.",
    };
  }

  try {
    await signIn("credentials", {
      email,
      password,
      redirectTo: safeRedirectPath(formData.get("next")),
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return {
        status: "error",
        message: "E-mail ou senha inválidos.",
      };
    }

    throw error;
  }

  return initialActionState;
}

export async function forgotPasswordAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = forgotPasswordSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return {
      status: "error",
      message: "Informe um e-mail válido.",
      fieldErrors: toFieldErrors(parsed.error),
    };
  }

  const { email } = parsed.data;
  const rateLimit = checkRateLimit(`forgot:${email}`, {
    limit: 3,
    windowMs: 15 * 60 * 1000,
  });

  if (!rateLimit.allowed) {
    return {
      status: "error",
      message: "Muitas solicitações. Aguarde alguns minutos.",
    };
  }

  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, name: true, email: true },
  });

  if (user) {
    await prisma.authToken.deleteMany({
      where: {
        userId: user.id,
        type: "PASSWORD_RESET",
        usedAt: null,
      },
    });

    const token = generateToken();
    const resetUrl = new URL("/reset-password", env.NEXT_PUBLIC_APP_URL);
    resetUrl.searchParams.set("token", token);

    await prisma.authToken.create({
      data: {
        userId: user.id,
        type: "PASSWORD_RESET",
        tokenHash: hashToken(token),
        expiresAt: new Date(Date.now() + HOUR),
      },
    });

    const content = passwordResetEmail(
      user.name ?? user.email,
      resetUrl.toString(),
    );
    const { sent } = await sendEmail({ to: user.email, ...content });

    if (!sent) {
      console.info(`[auth] Link de redefinição: ${resetUrl.toString()}`);
    }
  }

  return {
    status: "success",
    message:
      "Se o e-mail estiver cadastrado, enviaremos um link para redefinir a senha.",
  };
}

export async function resetPasswordAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = resetPasswordSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return {
      status: "error",
      message: "Confira os campos destacados.",
      fieldErrors: toFieldErrors(parsed.error),
    };
  }

  const { token, password } = parsed.data;
  const record = await prisma.authToken.findUnique({
    where: { tokenHash: hashToken(token) },
    select: {
      id: true,
      userId: true,
      type: true,
      expiresAt: true,
      usedAt: true,
    },
  });

  if (
    !record ||
    record.type !== "PASSWORD_RESET" ||
    record.usedAt ||
    record.expiresAt <= new Date()
  ) {
    return {
      status: "error",
      message:
        "Este link é inválido ou expirou. Solicite uma nova redefinição de senha.",
    };
  }

  const passwordHash = await hashPassword(password);
  const now = new Date();

  await prisma.$transaction([
    prisma.user.update({
      where: { id: record.userId },
      data: {
        passwordHash,
        tokenVersion: { increment: 1 },
      },
    }),
    prisma.authToken.update({
      where: { id: record.id },
      data: { usedAt: now },
    }),
    prisma.authToken.updateMany({
      where: {
        userId: record.userId,
        type: "PASSWORD_RESET",
        usedAt: null,
      },
      data: { usedAt: now },
    }),
  ]);

  redirect("/login?reset=1");
}

export async function resendVerificationAction(
  _previousState: ActionState,
): Promise<ActionState> {
  const session = await auth();

  if (!session?.user?.id) {
    return { status: "error", message: "Sessão expirada. Entre novamente." };
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, name: true, email: true, emailVerified: true },
  });

  if (!user) {
    return { status: "error", message: "Usuário não encontrado." };
  }

  if (user.emailVerified) {
    return { status: "success", message: "Seu e-mail já está verificado." };
  }

  const rateLimit = checkRateLimit(`verify:${user.id}`, {
    limit: 3,
    windowMs: HOUR,
  });

  if (!rateLimit.allowed) {
    return {
      status: "error",
      message: "Aguarde antes de solicitar um novo link.",
    };
  }

  await prisma.authToken.deleteMany({
    where: {
      userId: user.id,
      type: "EMAIL_VERIFICATION",
      usedAt: null,
    },
  });

  const token = generateToken();
  const verificationUrl = new URL(
    "/api/auth/verify-email",
    env.NEXT_PUBLIC_APP_URL,
  );
  verificationUrl.searchParams.set("token", token);

  await prisma.authToken.create({
    data: {
      userId: user.id,
      type: "EMAIL_VERIFICATION",
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + 24 * HOUR),
    },
  });

  const content = verificationEmail(
    user.name ?? user.email,
    verificationUrl.toString(),
  );
  const { sent } = await sendEmail({ to: user.email, ...content });

  if (!sent) {
    console.info(`[auth] Link de verificação: ${verificationUrl.toString()}`);
  }

  return {
    status: "success",
    message: "Enviamos um novo link de verificação para o seu e-mail.",
  };
}

export async function logoutAction(): Promise<void> {
  await signOut({ redirectTo: "/login" });
}

export async function revokeAllSessionsAction(): Promise<void> {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login");
  }

  const context = await getActiveOrganization();
  const now = new Date();

  await prisma.$transaction([
    prisma.user.update({
      where: { id: session.user.id },
      data: { tokenVersion: { increment: 1 } },
    }),
    ...(context
      ? [
          prisma.auditLog.create({
            data: {
              organizationId: context.organization.id,
              userId: session.user.id,
              action: "auth.sessions.revoke",
              entity: "User",
              entityId: session.user.id,
              metadata: { revokedAt: now.toISOString() },
            },
          }),
        ]
      : []),
  ]);

  await signOut({ redirectTo: "/login?revoked=1" });
}
