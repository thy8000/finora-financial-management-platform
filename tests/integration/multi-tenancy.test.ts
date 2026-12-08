import { randomUUID } from "node:crypto";

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { pickActiveMembership } from "@/server/organizations/resolve";

import {
  cleanupOrganizations,
  isDatabaseAvailable,
  prisma,
} from "./helpers/db";

const databaseAvailable = await isDatabaseAvailable();

describe.skipIf(!databaseAvailable)("isolamento multi-tenant", () => {
  const suffix = randomUUID().slice(0, 8);
  let userAId = "";
  let userBId = "";
  let organizationAId = "";
  let organizationBId = "";
  let accountBId = "";
  let categoryAId = "";

  beforeAll(async () => {
    if (!prisma) {
      return;
    }

    const [userA, userB] = await Promise.all([
      prisma.user.create({
        data: { name: "Tenant A", email: `tenant-a-${suffix}@finora.test` },
      }),
      prisma.user.create({
        data: { name: "Tenant B", email: `tenant-b-${suffix}@finora.test` },
      }),
    ]);

    userAId = userA.id;
    userBId = userB.id;

    const [organizationA, organizationB] = await Promise.all([
      prisma.organization.create({
        data: { name: "Tenant A", slug: `tenant-a-${suffix}` },
      }),
      prisma.organization.create({
        data: { name: "Tenant B", slug: `tenant-b-${suffix}` },
      }),
    ]);

    organizationAId = organizationA.id;
    organizationBId = organizationB.id;

    await prisma.membership.createMany({
      data: [
        {
          userId: userA.id,
          organizationId: organizationA.id,
          role: "OWNER",
        },
        {
          userId: userB.id,
          organizationId: organizationB.id,
          role: "OWNER",
        },
      ],
    });

    const [accountA, accountB] = await Promise.all([
      prisma.financialAccount.create({
        data: {
          organizationId: organizationA.id,
          name: "Conta A",
          type: "CHECKING",
        },
      }),
      prisma.financialAccount.create({
        data: {
          organizationId: organizationB.id,
          name: "Conta B",
          type: "CHECKING",
        },
      }),
    ]);

    accountBId = accountB.id;

    const categoryA = await prisma.category.create({
      data: {
        organizationId: organizationA.id,
        name: "Serviços",
        type: "INCOME",
      },
    });
    categoryAId = categoryA.id;

    await prisma.transaction.createMany({
      data: [
        {
          organizationId: organizationA.id,
          financialAccountId: accountA.id,
          categoryId: categoryA.id,
          description: "Receita A",
          amount: "100.00",
          type: "INCOME",
          status: "PAID",
          transactionDate: new Date("2026-12-01T12:00:00.000Z"),
          paidAt: new Date("2026-12-01T12:00:00.000Z"),
          createdById: userA.id,
        },
        {
          organizationId: organizationB.id,
          financialAccountId: accountB.id,
          description: "Receita B",
          amount: "200.00",
          type: "INCOME",
          status: "PAID",
          transactionDate: new Date("2026-12-01T12:00:00.000Z"),
          paidAt: new Date("2026-12-01T12:00:00.000Z"),
          createdById: userB.id,
        },
      ],
    });
  });

  afterAll(async () => {
    await cleanupOrganizations(
      [organizationAId, organizationBId],
      [userAId, userBId],
    );
    await prisma?.$disconnect();
  });

  it("consulta somente transações da organização informada", async () => {
    if (!prisma) {
      return;
    }

    const transactions = await prisma.transaction.findMany({
      where: { organizationId: organizationAId },
      select: { description: true },
    });

    expect(transactions).toEqual([{ description: "Receita A" }]);
  });

  it("rejeita transação que referencia conta de outro tenant", async () => {
    if (!prisma) {
      return;
    }

    await expect(
      prisma.transaction.create({
        data: {
          organizationId: organizationAId,
          financialAccountId: accountBId,
          categoryId: categoryAId,
          description: "Tentativa cross-tenant",
          amount: "50.00",
          type: "EXPENSE",
          status: "PENDING",
          transactionDate: new Date("2026-12-02T12:00:00.000Z"),
          createdById: userAId,
        },
      }),
    ).rejects.toMatchObject({ code: "P2003" });
  });

  it("faz fallback para a primeira organização quando o cookie é de outro tenant", async () => {
    if (!prisma) {
      return;
    }

    const memberships = await prisma.membership.findMany({
      where: {
        userId: userAId,
        organization: { archivedAt: null },
      },
      select: { organizationId: true },
      orderBy: { createdAt: "asc" },
    });

    const selected = pickActiveMembership(memberships, organizationBId);

    expect(selected?.organizationId).toBe(organizationAId);
  });

  it("ignora organização arquivada na resolução da organização ativa", async () => {
    if (!prisma) {
      return;
    }

    await prisma.organization.update({
      where: { id: organizationAId },
      data: { archivedAt: new Date() },
    });

    const memberships = await prisma.membership.findMany({
      where: {
        userId: userAId,
        organization: { archivedAt: null },
      },
      select: { organizationId: true },
    });

    expect(memberships).toHaveLength(0);
  });
});
