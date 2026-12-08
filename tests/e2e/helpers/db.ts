import "dotenv/config";

import { createHash, randomUUID } from "node:crypto";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../../../src/generated/prisma/client";
import { hashPassword } from "../../../src/lib/password";

const connectionString =
  process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL;

export const prisma = connectionString
  ? new PrismaClient({ adapter: new PrismaPg({ connectionString }) })
  : null;

export const DEMO_EMAIL = "demo@finora.app";
export const DEMO_PASSWORD = "Finora123!";
export const DEMO_ORGANIZATION_SLUG = "finora-demo";

export async function isDatabaseAvailable(): Promise<boolean> {
  if (!prisma) {
    return false;
  }

  try {
    await prisma.$queryRaw`SELECT 1`;
    return true;
  } catch {
    return false;
  }
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function getDemoContext() {
  if (!prisma) {
    throw new Error("Banco indisponível.");
  }

  const [user, organization] = await Promise.all([
    prisma.user.findUnique({
      where: { email: DEMO_EMAIL },
      select: { id: true, email: true },
    }),
    prisma.organization.findUnique({
      where: { slug: DEMO_ORGANIZATION_SLUG },
      select: { id: true, name: true },
    }),
  ]);

  if (!user || !organization) {
    throw new Error("Seed de demonstração não encontrado.");
  }

  return { user, organization };
}

export async function createUser({
  email,
  name = "Usuário E2E",
  password = "Senha1234",
  emailVerified = true,
}: {
  email: string;
  name?: string;
  password?: string;
  emailVerified?: boolean;
}) {
  if (!prisma) {
    throw new Error("Banco indisponível.");
  }

  return prisma.user.create({
    data: {
      name,
      email,
      passwordHash: await hashPassword(password),
      emailVerified: emailVerified ? new Date() : null,
    },
  });
}

export async function createOrganizationForUser({
  userId,
  name,
  role = "OWNER",
  archived = false,
}: {
  userId: string;
  name: string;
  role?: "OWNER" | "ADMIN" | "MEMBER";
  archived?: boolean;
}) {
  if (!prisma) {
    throw new Error("Banco indisponível.");
  }

  const organization = await prisma.organization.create({
    data: {
      name,
      slug: `e2e-${randomUUID().slice(0, 12)}`,
      archivedAt: archived ? new Date() : null,
    },
  });

  await prisma.membership.create({
    data: { userId, organizationId: organization.id, role },
  });

  return organization;
}

export async function createUserWithOrganization({
  email,
  name,
  password,
  organizationName,
  emailVerified = true,
}: {
  email: string;
  name?: string;
  password?: string;
  organizationName: string;
  emailVerified?: boolean;
}) {
  const user = await createUser({ email, name, password, emailVerified });
  const organization = await createOrganizationForUser({
    userId: user.id,
    name: organizationName,
  });

  return { user, organization };
}

export async function addMembership({
  userId,
  organizationId,
  role = "MEMBER",
}: {
  userId: string;
  organizationId: string;
  role?: "OWNER" | "ADMIN" | "MEMBER";
}) {
  if (!prisma) {
    throw new Error("Banco indisponível.");
  }

  return prisma.membership.create({
    data: { userId, organizationId, role },
  });
}

export async function createInvitation({
  organizationId,
  invitedById,
  email,
  token,
  role = "MEMBER",
  expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
}: {
  organizationId: string;
  invitedById: string;
  email: string;
  token: string;
  role?: "ADMIN" | "MEMBER";
  expiresAt?: Date;
}) {
  if (!prisma) {
    throw new Error("Banco indisponível.");
  }

  return prisma.invitation.create({
    data: {
      organizationId,
      invitedById,
      email,
      role,
      tokenHash: hashToken(token),
      expiresAt,
    },
  });
}

export async function createAuthToken({
  userId,
  type,
  token,
  expiresAt,
}: {
  userId: string;
  type: "EMAIL_VERIFICATION" | "PASSWORD_RESET";
  token: string;
  expiresAt: Date;
}) {
  if (!prisma) {
    throw new Error("Banco indisponível.");
  }

  return prisma.authToken.create({
    data: {
      userId,
      type,
      tokenHash: hashToken(token),
      expiresAt,
    },
  });
}

export async function deleteUserById(userId: string): Promise<void> {
  if (!prisma) {
    return;
  }

  await prisma.invitation.deleteMany({ where: { invitedById: userId } });
  await prisma.membership.deleteMany({ where: { userId } });
  await prisma.authToken.deleteMany({ where: { userId } });
  await prisma.account.deleteMany({ where: { userId } });
  await prisma.session.deleteMany({ where: { userId } });
  await prisma.auditLog.updateMany({
    where: { userId },
    data: { userId: null },
  });
  await prisma.user.deleteMany({ where: { id: userId } });
}

export async function cleanupOrganizations(
  organizationIds: string[],
  userIds: string[] = [],
): Promise<void> {
  if (!prisma || organizationIds.length === 0) {
    return;
  }

  const where = { organizationId: { in: organizationIds } };

  await prisma.payment.deleteMany({ where });
  await prisma.invoiceItem.deleteMany({
    where: { invoice: { organizationId: { in: organizationIds } } },
  });
  await prisma.invoice.deleteMany({ where });
  await prisma.transaction.deleteMany({ where });
  await prisma.category.deleteMany({ where });
  await prisma.financialAccount.deleteMany({ where });
  await prisma.customer.deleteMany({ where });
  await prisma.invitation.deleteMany({ where });
  await prisma.auditLog.deleteMany({ where });
  await prisma.membership.deleteMany({ where });
  await prisma.organization.deleteMany({
    where: { id: { in: organizationIds } },
  });

  for (const userId of userIds) {
    await deleteUserById(userId);
  }
}
