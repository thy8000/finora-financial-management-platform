import Decimal from "decimal.js";
import type { z } from "zod";

import type {
  createAccountSchema,
  updateAccountSchema,
} from "@/features/accounts/schemas";
import { centsToDecimalString, parseAmountToCents } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import { DomainError } from "@/server/errors";

type CreateAccountInput = z.infer<typeof createAccountSchema>;
type UpdateAccountInput = z.infer<typeof updateAccountSchema>;

export async function getAccountsWithBalances(organizationId: string) {
  const [accounts, groups] = await Promise.all([
    prisma.financialAccount.findMany({
      where: { organizationId },
      orderBy: [{ isActive: "desc" }, { createdAt: "asc" }],
    }),
    prisma.transaction.groupBy({
      by: ["financialAccountId", "type"],
      where: { organizationId, status: "PAID" },
      _sum: { amount: true },
    }),
  ]);

  const movementByAccount = new Map<string, Decimal>();

  for (const group of groups) {
    const current =
      movementByAccount.get(group.financialAccountId) ?? new Decimal(0);
    const amount = group._sum.amount
      ? new Decimal(group._sum.amount.toString())
      : new Decimal(0);

    movementByAccount.set(
      group.financialAccountId,
      group.type === "INCOME" ? current.plus(amount) : current.minus(amount),
    );
  }

  return accounts.map((account) => ({
    ...account,
    balance: new Decimal(account.initialBalance.toString())
      .plus(movementByAccount.get(account.id) ?? 0)
      .toFixed(2),
  }));
}

export async function createAccountForOrganization({
  organizationId,
  userId,
  input,
}: {
  organizationId: string;
  userId: string;
  input: CreateAccountInput;
}) {
  const initialBalanceCents = parseAmountToCents(input.initialBalance, {
    allowZero: true,
  });

  if (initialBalanceCents === null) {
    throw new DomainError("Saldo inicial inválido.", "INVALID_AMOUNT");
  }

  return prisma.$transaction(async (transaction) => {
    const account = await transaction.financialAccount.create({
      data: {
        organizationId,
        name: input.name,
        type: input.type,
        initialBalance: centsToDecimalString(initialBalanceCents),
        currency: "BRL",
      },
    });

    await transaction.auditLog.create({
      data: {
        organizationId,
        userId,
        action: "account.create",
        entity: "FinancialAccount",
        entityId: account.id,
        metadata: {
          name: account.name,
          type: account.type,
          initialBalance: account.initialBalance.toString(),
        },
      },
    });

    return account;
  });
}

export async function updateAccountForOrganization({
  organizationId,
  userId,
  input,
}: {
  organizationId: string;
  userId: string;
  input: UpdateAccountInput;
}) {
  const account = await prisma.financialAccount.findFirst({
    where: { id: input.accountId, organizationId },
    select: { id: true, name: true, type: true },
  });

  if (!account) {
    throw new DomainError("Conta não encontrada.", "NOT_FOUND");
  }

  const initialBalanceCents = parseAmountToCents(input.initialBalance, {
    allowZero: true,
  });

  if (initialBalanceCents === null) {
    throw new DomainError("Saldo inicial inválido.", "INVALID_AMOUNT");
  }

  return prisma.$transaction(async (transaction) => {
    const updated = await transaction.financialAccount.update({
      where: { id: account.id },
      data: {
        name: input.name,
        type: input.type,
        initialBalance: centsToDecimalString(initialBalanceCents),
      },
    });

    await transaction.auditLog.create({
      data: {
        organizationId,
        userId,
        action: "account.update",
        entity: "FinancialAccount",
        entityId: updated.id,
        metadata: {
          previousName: account.name,
          name: updated.name,
          previousType: account.type,
          type: updated.type,
          initialBalance: updated.initialBalance.toString(),
        },
      },
    });

    return updated;
  });
}

export async function toggleAccountActiveForOrganization({
  organizationId,
  userId,
  accountId,
  isActive,
}: {
  organizationId: string;
  userId: string;
  accountId: string;
  isActive: boolean;
}) {
  const account = await prisma.financialAccount.findFirst({
    where: { id: accountId, organizationId },
    select: { id: true, name: true, isActive: true },
  });

  if (!account) {
    throw new DomainError("Conta não encontrada.", "NOT_FOUND");
  }

  if (!isActive) {
    const pendingTransactions = await prisma.transaction.count({
      where: {
        organizationId,
        financialAccountId: account.id,
        status: "PENDING",
      },
    });

    if (pendingTransactions > 0) {
      throw new DomainError(
        "Não é possível arquivar uma conta com transações pendentes.",
        "ACCOUNT_HAS_PENDING_TRANSACTIONS",
      );
    }
  }

  return prisma.$transaction(async (transaction) => {
    const updated = await transaction.financialAccount.update({
      where: { id: account.id },
      data: {
        isActive,
        archivedAt: isActive ? null : new Date(),
      },
    });

    await transaction.auditLog.create({
      data: {
        organizationId,
        userId,
        action: isActive ? "account.reactivate" : "account.archive",
        entity: "FinancialAccount",
        entityId: updated.id,
        metadata: { name: updated.name },
      },
    });

    return updated;
  });
}
