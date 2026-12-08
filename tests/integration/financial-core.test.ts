import { randomUUID } from "node:crypto";

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { getAccountsWithBalances } from "@/features/accounts/services";
import {
  cancelTransactionForOrganization,
  createTransactionForOrganization,
  getTransactionSummary,
  markTransactionPaidForOrganization,
} from "@/features/transactions/services";
import { DomainError } from "@/server/errors";

import {
  cleanupOrganizations,
  createUser,
  createOrganizationForUser,
  isDatabaseAvailable,
  prisma,
} from "./helpers/db";

const databaseAvailable = await isDatabaseAvailable();

describe.skipIf(!databaseAvailable)("núcleo financeiro", () => {
  const suffix = randomUUID().slice(0, 8);
  let userId = "";
  let organizationId = "";
  let otherOrganizationId = "";
  let accountId = "";
  let otherAccountId = "";
  let incomeCategoryId = "";
  let expenseCategoryId = "";

  beforeAll(async () => {
    if (!prisma) {
      return;
    }

    const user = await createUser({
      email: `finance-${suffix}@finora.test`,
    });
    userId = user.id;

    const organization = await createOrganizationForUser({
      userId,
      name: `Finance ${suffix}`,
    });
    organizationId = organization.id;

    const otherOrganization = await createOrganizationForUser({
      userId,
      name: `Other ${suffix}`,
    });
    otherOrganizationId = otherOrganization.id;

    const [account, otherAccount, incomeCategory, expenseCategory] =
      await Promise.all([
        prisma.financialAccount.create({
          data: {
            organizationId,
            name: "Conta principal",
            type: "CHECKING",
            initialBalance: "500.00",
          },
        }),
        prisma.financialAccount.create({
          data: {
            organizationId: otherOrganizationId,
            name: "Conta externa",
            type: "CHECKING",
            initialBalance: "0.00",
          },
        }),
        prisma.category.create({
          data: {
            organizationId,
            name: "Serviços",
            type: "INCOME",
          },
        }),
        prisma.category.create({
          data: {
            organizationId,
            name: "Aluguel",
            type: "EXPENSE",
          },
        }),
      ]);

    accountId = account.id;
    otherAccountId = otherAccount.id;
    incomeCategoryId = incomeCategory.id;
    expenseCategoryId = expenseCategory.id;
  });

  afterAll(async () => {
    await cleanupOrganizations([organizationId, otherOrganizationId], [userId]);
    await prisma?.$disconnect();
  });

  async function getBalance() {
    if (!prisma) {
      throw new Error("Banco indisponível.");
    }

    const accounts = await getAccountsWithBalances(organizationId);
    return accounts.find((account) => account.id === accountId)?.balance;
  }

  it("considera apenas transações pagas no saldo e preserva cancelamento", async () => {
    const input = {
      type: "INCOME" as const,
      description: "Receita de teste",
      amount: "1.000,00",
      transactionDate: "2026-12-01",
      dueDate: "2026-12-10",
      status: "PENDING" as const,
      financialAccountId: accountId,
      categoryId: incomeCategoryId,
      paidAt: "",
    };

    const transaction = await createTransactionForOrganization({
      organizationId,
      userId,
      input,
    });

    expect(transaction.status).toBe("PENDING");
    expect(transaction.paidAt).toBeNull();
    await expect(getBalance()).resolves.toBe("500.00");

    await markTransactionPaidForOrganization({
      organizationId,
      userId,
      transactionId: transaction.id,
    });

    await expect(getBalance()).resolves.toBe("1500.00");

    let summary = await getTransactionSummary(organizationId, {});
    expect(summary.realizedIncome).toBe("1000.00");
    expect(summary.realizedResult).toBe("1000.00");

    await cancelTransactionForOrganization({
      organizationId,
      userId,
      transactionId: transaction.id,
      reason: "Teste de estorno",
    });

    await expect(getBalance()).resolves.toBe("500.00");
    summary = await getTransactionSummary(organizationId, {});
    expect(summary.realizedIncome).toBe("0.00");

    const stored = await prisma?.transaction.findUnique({
      where: { id: transaction.id },
      select: {
        status: true,
        cancelledAt: true,
        cancellationReason: true,
      },
    });

    expect(stored?.status).toBe("CANCELLED");
    expect(stored?.cancelledAt).toBeInstanceOf(Date);
    expect(stored?.cancellationReason).toBe("Teste de estorno");
  });

  it("rejeita categoria incompatível com o tipo", async () => {
    await expect(
      createTransactionForOrganization({
        organizationId,
        userId,
        input: {
          type: "INCOME",
          description: "Receita com categoria errada",
          amount: "100,00",
          transactionDate: "2026-12-01",
          dueDate: "",
          status: "PENDING",
          financialAccountId: accountId,
          categoryId: expenseCategoryId,
          paidAt: "",
        },
      }),
    ).rejects.toMatchObject<Partial<DomainError>>({
      code: "CATEGORY_TYPE_MISMATCH",
    });
  });

  it("rejeita conta de outra organização", async () => {
    await expect(
      createTransactionForOrganization({
        organizationId,
        userId,
        input: {
          type: "EXPENSE",
          description: "Despesa cross-tenant",
          amount: "100,00",
          transactionDate: "2026-12-01",
          dueDate: "",
          status: "PENDING",
          financialAccountId: otherAccountId,
          categoryId: "",
          paidAt: "",
        },
      }),
    ).rejects.toMatchObject<Partial<DomainError>>({
      code: "INVALID_ACCOUNT",
    });
  });

  it("persiste paidAt como instante civil ao meio-dia UTC", async () => {
    const transaction = await createTransactionForOrganization({
      organizationId,
      userId,
      input: {
        type: "INCOME",
        description: "Receita paga com data civil",
        amount: "10,00",
        transactionDate: "2026-12-02",
        dueDate: "",
        status: "PAID",
        financialAccountId: accountId,
        categoryId: incomeCategoryId,
        paidAt: "2026-12-02",
      },
    });

    expect(transaction.paidAt?.toISOString()).toBe("2026-12-02T12:00:00.000Z");
  });
});
