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
  await prisma.auditLog.deleteMany({ where });
  await prisma.membership.deleteMany({ where });
  await prisma.organization.deleteMany({
    where: { id: { in: organizationIds } },
  });

  if (userIds.length > 0) {
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
  }
}
