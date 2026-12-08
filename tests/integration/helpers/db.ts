import { randomUUID } from "node:crypto";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../../../src/generated/prisma/client";

const connectionString =
  process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL;

export const prisma = connectionString
  ? new PrismaClient({
      adapter: new PrismaPg({ connectionString }),
    })
  : null;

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

export async function createUser({
  email,
  name = "Usuário de teste",
}: {
  email: string;
  name?: string;
}) {
  if (!prisma) {
    throw new Error("Banco indisponível.");
  }

  return prisma.user.create({
    data: { email, name },
  });
}

export async function createOrganizationForUser({
  userId,
  name,
  role = "OWNER",
}: {
  userId: string;
  name: string;
  role?: "OWNER" | "ADMIN" | "MEMBER";
}) {
  if (!prisma) {
    throw new Error("Banco indisponível.");
  }

  const organization = await prisma.organization.create({
    data: {
      name,
      slug: `test-${randomUUID().slice(0, 12)}`,
    },
  });

  await prisma.membership.create({
    data: { userId, organizationId: organization.id, role },
  });

  return organization;
}

export async function cleanupOrganizations(
  organizationIds: string[],
  userIds: string[] = [],
): Promise<void> {
  if (!prisma) {
    return;
  }

  const validOrganizationIds = organizationIds.filter(Boolean);

  if (validOrganizationIds.length === 0) {
    return;
  }

  const where = { organizationId: { in: validOrganizationIds } };

  await prisma.payment.deleteMany({ where });
  await prisma.invoiceItem.deleteMany({
    where: { invoice: { organizationId: { in: validOrganizationIds } } },
  });
  await prisma.invoice.deleteMany({ where });
  await prisma.transaction.deleteMany({ where });
  await prisma.category.deleteMany({ where });
  await prisma.financialAccount.deleteMany({ where });
  await prisma.customer.deleteMany({ where });
  await prisma.auditLog.deleteMany({ where });
  await prisma.membership.deleteMany({ where });
  await prisma.organization.deleteMany({
    where: { id: { in: validOrganizationIds } },
  });

  const validUserIds = userIds.filter(Boolean);

  if (validUserIds.length > 0) {
    await prisma.user.deleteMany({ where: { id: { in: validUserIds } } });
  }
}
