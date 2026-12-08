"use server";

import { randomUUID } from "node:crypto";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { env } from "@/config/env";
import { DEFAULT_CATEGORIES } from "@/features/organizations/default-categories";
import {
  archiveOrganizationSchema,
  createOrganizationSchema,
  inviteMemberSchema,
  invitationActionSchema,
  removeMemberSchema,
  transferOwnershipSchema,
  updateMemberRoleSchema,
  updateOrganizationSchema,
} from "@/features/organizations/schemas";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/slug";
import { generateToken, hashToken } from "@/lib/tokens";
import { assertCanAddMember } from "@/features/subscriptions/services";
import { DomainError } from "@/server/errors";
import {
  clearActiveOrganizationCookie,
  requireActiveOrganization,
  setActiveOrganizationCookie,
} from "@/server/organizations/active";
import { requireUser } from "@/server/auth/session";
import { invitationEmail, sendEmail } from "@/server/email";
import { can } from "@/server/permissions";
import { checkRateLimit } from "@/server/rate-limit";
import type { ActionState } from "@/types/actions";

const DAY = 24 * 60 * 60 * 1000;

function toFieldErrors(error: z.ZodError): Record<string, string[]> {
  const flat = z.flattenError(error);

  return Object.fromEntries(
    Object.entries(flat.fieldErrors).filter(
      (entry): entry is [string, string[]] =>
        Array.isArray(entry[1]) && entry[1].length > 0,
    ),
  );
}

async function getAvailableSlug(name: string): Promise<string> {
  const base = slugify(name);
  let candidate = base;

  for (let suffix = 2; suffix <= 20; suffix += 1) {
    const existing = await prisma.organization.findUnique({
      where: { slug: candidate },
      select: { id: true },
    });

    if (!existing) {
      return candidate;
    }

    candidate = `${base}-${suffix}`.slice(0, 60).replace(/-+$/g, "");
  }

  return `${base.slice(0, 54)}-${randomUUID().slice(0, 4)}`;
}

export async function createOrganizationAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const parsed = createOrganizationSchema.safeParse(
    Object.fromEntries(formData),
  );

  if (!parsed.success) {
    return {
      status: "error",
      message: "Informe um nome válido.",
      fieldErrors: {
        name: parsed.error.issues.map((issue) => issue.message),
      },
    };
  }

  const rateLimit = checkRateLimit(`organization:create:${user.id}`, {
    limit: 10,
    windowMs: 60 * 60 * 1000,
  });

  if (!rateLimit.allowed) {
    return {
      status: "error",
      message: "Muitas criações em pouco tempo. Aguarde alguns minutos.",
    };
  }

  const slug = await getAvailableSlug(parsed.data.name);

  const organization = await prisma.organization.create({
    data: {
      name: parsed.data.name,
      slug,
      memberships: {
        create: {
          userId: user.id,
          role: "OWNER",
        },
      },
      categories: {
        createMany: {
          data: DEFAULT_CATEGORIES.map((category) => ({
            ...category,
            isDefault: true,
          })),
        },
      },
    },
    select: { id: true },
  });

  await prisma.auditLog.create({
    data: {
      organizationId: organization.id,
      userId: user.id,
      action: "organization.create",
      entity: "Organization",
      entityId: organization.id,
      metadata: { name: parsed.data.name, slug },
    },
  });

  await setActiveOrganizationCookie(organization.id);
  revalidatePath("/settings/members");
  redirect("/dashboard");
}

export async function switchOrganizationAction(
  formData: FormData,
): Promise<void> {
  const user = await requireUser();
  const organizationId = String(formData.get("organizationId") ?? "");

  if (organizationId) {
    const membership = await prisma.membership.findUnique({
      where: {
        userId_organizationId: {
          userId: user.id,
          organizationId,
        },
      },
      select: { id: true },
    });

    if (membership) {
      await setActiveOrganizationCookie(organizationId);
    }
  }

  redirect("/dashboard");
}

export async function updateOrganizationAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const context = await requireActiveOrganization();

  if (!can(context.membership.role, "organization:update")) {
    return {
      status: "error",
      message: "Seu papel não permite editar a organização.",
    };
  }

  const parsed = updateOrganizationSchema.safeParse(
    Object.fromEntries(formData),
  );

  if (!parsed.success) {
    return {
      status: "error",
      message: "Confira os campos destacados.",
      fieldErrors: toFieldErrors(parsed.error),
    };
  }

  await prisma.organization.update({
    where: { id: context.organization.id },
    data: {
      name: parsed.data.name,
      document: parsed.data.document ?? null,
      email: parsed.data.email ?? null,
      phone: parsed.data.phone ?? null,
    },
  });

  await prisma.auditLog.create({
    data: {
      organizationId: context.organization.id,
      userId: context.user.id,
      action: "organization.update",
      entity: "Organization",
      entityId: context.organization.id,
      metadata: {
        name: parsed.data.name,
        document: parsed.data.document ?? null,
        email: parsed.data.email ?? null,
        phone: parsed.data.phone ?? null,
      },
    },
  });

  revalidatePath("/settings/organization");

  return {
    status: "success",
    message: "Dados da organização atualizados.",
  };
}

export async function inviteMemberAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const context = await requireActiveOrganization();

  if (!can(context.membership.role, "members:invite")) {
    return {
      status: "error",
      message: "Seu papel não permite convidar membros.",
    };
  }

  const parsed = inviteMemberSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return {
      status: "error",
      message: "Confira o e-mail e o papel.",
      fieldErrors: toFieldErrors(parsed.error),
    };
  }

  if (parsed.data.role === "ADMIN" && context.membership.role !== "OWNER") {
    return {
      status: "error",
      message: "Apenas o proprietário pode convidar administradores.",
    };
  }

  const existingUser = await prisma.user.findUnique({
    where: { email: parsed.data.email },
    select: {
      id: true,
      memberships: {
        where: { organizationId: context.organization.id },
        select: { id: true },
      },
    },
  });

  if (existingUser && existingUser.memberships.length > 0) {
    return {
      status: "error",
      message: "Este e-mail já participa da organização.",
    };
  }

  const pendingInvitation = await prisma.invitation.findFirst({
    where: {
      organizationId: context.organization.id,
      email: parsed.data.email,
      status: "PENDING",
      expiresAt: { gt: new Date() },
    },
    select: { id: true },
  });

  if (pendingInvitation) {
    return {
      status: "error",
      message: "Já existe um convite pendente para este e-mail.",
    };
  }

  try {
    await assertCanAddMember(context.organization.id);
  } catch (error) {
    if (error instanceof DomainError) {
      return { status: "error", message: error.message };
    }
    throw error;
  }

  const token = generateToken();
  const inviteUrl = new URL("/invitations/accept", env.NEXT_PUBLIC_APP_URL);
  inviteUrl.searchParams.set("token", token);

  await prisma.invitation.create({
    data: {
      organizationId: context.organization.id,
      email: parsed.data.email,
      role: parsed.data.role,
      tokenHash: hashToken(token),
      invitedById: context.user.id,
      expiresAt: new Date(Date.now() + 7 * DAY),
    },
  });

  await prisma.auditLog.create({
    data: {
      organizationId: context.organization.id,
      userId: context.user.id,
      action: "member.invite",
      entity: "Invitation",
      metadata: {
        email: parsed.data.email,
        role: parsed.data.role,
      },
    },
  });

  const inviterName = context.user.name ?? context.user.email ?? "Alguém";
  const content = invitationEmail(
    context.organization.name,
    inviterName,
    inviteUrl.toString(),
  );
  const { sent } = await sendEmail({
    to: parsed.data.email,
    ...content,
  });

  if (!sent) {
    console.info(`[organization] Link de convite: ${inviteUrl.toString()}`);
  }

  revalidatePath("/settings/members");

  return {
    status: "success",
    message: `${parsed.data.email} foi convidado para ${context.organization.name}.`,
  };
}

export async function updateMemberRoleAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const context = await requireActiveOrganization();

  if (!can(context.membership.role, "members:manage")) {
    return {
      status: "error",
      message: "Apenas o proprietário pode alterar papéis.",
    };
  }

  const parsed = updateMemberRoleSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return { status: "error", message: "Dados do membro inválidos." };
  }

  const target = await prisma.membership.findFirst({
    where: {
      id: parsed.data.membershipId,
      organizationId: context.organization.id,
    },
    select: { id: true, role: true, userId: true },
  });

  if (!target) {
    return { status: "error", message: "Membro não encontrado." };
  }

  if (target.role === "OWNER") {
    return {
      status: "error",
      message: "O papel do proprietário não pode ser alterado.",
    };
  }

  await prisma.membership.update({
    where: { id: target.id },
    data: { role: parsed.data.role },
  });

  await prisma.auditLog.create({
    data: {
      organizationId: context.organization.id,
      userId: context.user.id,
      action: "member.role.update",
      entity: "Membership",
      entityId: target.id,
      metadata: {
        targetUserId: target.userId,
        role: parsed.data.role,
      },
    },
  });

  revalidatePath("/settings/members");

  return { status: "success", message: "Papel atualizado." };
}

export async function removeMemberAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const context = await requireActiveOrganization();

  if (!can(context.membership.role, "members:manage")) {
    return {
      status: "error",
      message: "Apenas o proprietário pode remover membros.",
    };
  }

  const parsed = removeMemberSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return { status: "error", message: "Membro inválido." };
  }

  const target = await prisma.membership.findFirst({
    where: {
      id: parsed.data.membershipId,
      organizationId: context.organization.id,
    },
    select: {
      id: true,
      role: true,
      userId: true,
      user: { select: { email: true } },
    },
  });

  if (!target) {
    return { status: "error", message: "Membro não encontrado." };
  }

  if (target.role === "OWNER") {
    return {
      status: "error",
      message:
        "O proprietário não pode ser removido. Transfira a propriedade antes.",
    };
  }

  await prisma.$transaction([
    prisma.membership.delete({ where: { id: target.id } }),
    prisma.auditLog.create({
      data: {
        organizationId: context.organization.id,
        userId: context.user.id,
        action: "member.remove",
        entity: "Membership",
        entityId: target.id,
        metadata: {
          email: target.user.email,
          role: target.role,
        },
      },
    }),
  ]);

  revalidatePath("/settings/members");

  return { status: "success", message: "Membro removido da organização." };
}

export async function transferOwnershipAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const context = await requireActiveOrganization();

  if (!can(context.membership.role, "members:manage")) {
    return {
      status: "error",
      message: "Apenas o proprietário pode transferir a propriedade.",
    };
  }

  const parsed = transferOwnershipSchema.safeParse(
    Object.fromEntries(formData),
  );

  if (!parsed.success) {
    return { status: "error", message: "Membro inválido." };
  }

  const target = await prisma.membership.findFirst({
    where: {
      id: parsed.data.membershipId,
      organizationId: context.organization.id,
    },
    select: {
      id: true,
      role: true,
      userId: true,
      user: { select: { email: true } },
    },
  });

  if (!target) {
    return { status: "error", message: "Membro não encontrado." };
  }

  if (target.id === context.membership.id) {
    return {
      status: "error",
      message: "Escolha outro membro para receber a propriedade.",
    };
  }

  if (target.role === "OWNER") {
    return { status: "error", message: "Este membro já é proprietário." };
  }

  await prisma.$transaction([
    prisma.membership.update({
      where: { id: context.membership.id },
      data: { role: "ADMIN" },
    }),
    prisma.membership.update({
      where: { id: target.id },
      data: { role: "OWNER" },
    }),
    prisma.auditLog.create({
      data: {
        organizationId: context.organization.id,
        userId: context.user.id,
        action: "member.ownership.transfer",
        entity: "Membership",
        entityId: target.id,
        metadata: {
          previousOwnerUserId: context.user.id,
          newOwnerUserId: target.userId,
          email: target.user.email,
        },
      },
    }),
  ]);

  revalidatePath("/settings/members");

  return {
    status: "success",
    message: "Propriedade transferida. Você agora é administrador.",
  };
}

export async function revokeInvitationAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const context = await requireActiveOrganization();

  if (!can(context.membership.role, "members:invite")) {
    return {
      status: "error",
      message: "Seu papel não permite cancelar convites.",
    };
  }

  const parsed = invitationActionSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return { status: "error", message: "Convite inválido." };
  }

  const invitation = await prisma.invitation.findFirst({
    where: {
      id: parsed.data.invitationId,
      organizationId: context.organization.id,
    },
    select: { id: true, email: true, status: true },
  });

  if (!invitation) {
    return { status: "error", message: "Convite não encontrado." };
  }

  await prisma.$transaction([
    prisma.invitation.update({
      where: { id: invitation.id },
      data: { status: "REVOKED" },
    }),
    prisma.auditLog.create({
      data: {
        organizationId: context.organization.id,
        userId: context.user.id,
        action: "member.invitation.revoke",
        entity: "Invitation",
        entityId: invitation.id,
        metadata: { email: invitation.email },
      },
    }),
  ]);

  revalidatePath("/settings/members");

  return { status: "success", message: "Convite cancelado." };
}

export async function resendInvitationAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const context = await requireActiveOrganization();

  if (!can(context.membership.role, "members:invite")) {
    return {
      status: "error",
      message: "Seu papel não permite reenviar convites.",
    };
  }

  const parsed = invitationActionSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return { status: "error", message: "Convite inválido." };
  }

  const invitation = await prisma.invitation.findFirst({
    where: {
      id: parsed.data.invitationId,
      organizationId: context.organization.id,
      status: { in: ["PENDING", "EXPIRED"] },
    },
    select: {
      id: true,
      email: true,
      role: true,
      status: true,
    },
  });

  if (!invitation) {
    return { status: "error", message: "Convite não encontrado." };
  }

  if (invitation.role === "ADMIN" && context.membership.role !== "OWNER") {
    return {
      status: "error",
      message: "Apenas o proprietário pode reenviar convites de administrador.",
    };
  }

  const token = generateToken();
  const inviteUrl = new URL("/invitations/accept", env.NEXT_PUBLIC_APP_URL);
  inviteUrl.searchParams.set("token", token);

  await prisma.$transaction([
    prisma.invitation.update({
      where: { id: invitation.id },
      data: {
        tokenHash: hashToken(token),
        status: "PENDING",
        expiresAt: new Date(Date.now() + 7 * DAY),
        acceptedAt: null,
      },
    }),
    prisma.auditLog.create({
      data: {
        organizationId: context.organization.id,
        userId: context.user.id,
        action: "member.invitation.resend",
        entity: "Invitation",
        entityId: invitation.id,
        metadata: { email: invitation.email, role: invitation.role },
      },
    }),
  ]);

  const inviterName = context.user.name ?? context.user.email ?? "Alguém";
  const content = invitationEmail(
    context.organization.name,
    inviterName,
    inviteUrl.toString(),
  );
  const { sent } = await sendEmail({ to: invitation.email, ...content });

  if (!sent) {
    console.info(`[organization] Link de convite: ${inviteUrl.toString()}`);
  }

  revalidatePath("/settings/members");

  return {
    status: "success",
    message: `Convite reenviado para ${invitation.email}.`,
  };
}

export async function archiveOrganizationAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const context = await requireActiveOrganization();

  if (!can(context.membership.role, "organization:delete")) {
    return {
      status: "error",
      message: "Apenas o proprietário pode arquivar a organização.",
    };
  }

  const parsed = archiveOrganizationSchema.safeParse(
    Object.fromEntries(formData),
  );

  if (!parsed.success) {
    return { status: "error", message: "Confirme o nome da organização." };
  }

  if (parsed.data.confirmName !== context.organization.name) {
    return {
      status: "error",
      message: "O nome digitado não corresponde ao nome da organização.",
    };
  }

  await prisma.$transaction([
    prisma.organization.update({
      where: { id: context.organization.id },
      data: { archivedAt: new Date() },
    }),
    prisma.auditLog.create({
      data: {
        organizationId: context.organization.id,
        userId: context.user.id,
        action: "organization.archive",
        entity: "Organization",
        entityId: context.organization.id,
        metadata: { name: context.organization.name },
      },
    }),
  ]);

  await clearActiveOrganizationCookie();
  revalidatePath("/dashboard");
  redirect("/dashboard");
}

export async function acceptInvitationAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const token = String(formData.get("token") ?? "");

  if (!token) {
    return { status: "error", message: "Convite inválido." };
  }

  const invitation = await prisma.invitation.findUnique({
    where: { tokenHash: hashToken(token) },
    select: {
      id: true,
      organizationId: true,
      email: true,
      role: true,
      status: true,
      expiresAt: true,
      organization: { select: { name: true } },
    },
  });

  if (
    !invitation ||
    invitation.status !== "PENDING" ||
    invitation.expiresAt <= new Date()
  ) {
    return {
      status: "error",
      message: "Este convite é inválido ou expirou.",
    };
  }

  if (
    !user.email ||
    user.email.toLowerCase() !== invitation.email.toLowerCase()
  ) {
    return {
      status: "error",
      message: "Este convite foi enviado para outro e-mail.",
    };
  }

  const existingMembership = await prisma.membership.findUnique({
    where: {
      userId_organizationId: {
        userId: user.id,
        organizationId: invitation.organizationId,
      },
    },
    select: { id: true },
  });

  if (!existingMembership) {
    try {
      await assertCanAddMember(invitation.organizationId);
    } catch (error) {
      if (error instanceof DomainError) {
        return { status: "error", message: error.message };
      }
      throw error;
    }

    await prisma.$transaction([
      prisma.membership.create({
        data: {
          userId: user.id,
          organizationId: invitation.organizationId,
          role: invitation.role,
        },
      }),
      prisma.invitation.update({
        where: { id: invitation.id },
        data: { status: "ACCEPTED", acceptedAt: new Date() },
      }),
      prisma.auditLog.create({
        data: {
          organizationId: invitation.organizationId,
          userId: user.id,
          action: "member.invitation.accept",
          entity: "Invitation",
          entityId: invitation.id,
          metadata: { role: invitation.role },
        },
      }),
    ]);
  } else {
    await prisma.invitation.update({
      where: { id: invitation.id },
      data: { status: "ACCEPTED", acceptedAt: new Date() },
    });
  }

  await setActiveOrganizationCookie(invitation.organizationId);
  revalidatePath("/settings/members");
  redirect("/dashboard");
}
