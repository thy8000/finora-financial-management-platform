import Decimal from "decimal.js";
import type { Prisma } from "@/generated/prisma/client";

import type {
  CreateTransactionInput,
  UpdateTransactionInput,
} from "@/features/transactions/schemas";
import { parseCivilDateInput, parseCivilDateInstant } from "@/lib/date";
import { centsToDecimalString, parseAmountToCents } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import { assertCanCreateTransaction } from "@/features/subscriptions/services";
import { DomainError } from "@/server/errors";

async function validateAccount({
  organizationId,
  accountId,
  requireActive,
}: {
  organizationId: string;
  accountId: string;
  requireActive: boolean;
}) {
  const account = await prisma.financialAccount.findFirst({
    where: {
      id: accountId,
      organizationId,
      ...(requireActive ? { isActive: true } : {}),
    },
    select: { id: true, name: true },
  });

  if (!account) {
    throw new DomainError(
      "Conta não encontrada ou inativa.",
      "INVALID_ACCOUNT",
    );
  }

  return account;
}

async function validateCategory({
  organizationId,
  categoryId,
  type,
  requireActive,
}: {
  organizationId: string;
  categoryId: string;
  type: "INCOME" | "EXPENSE";
  requireActive: boolean;
}) {
  const category = await prisma.category.findFirst({
    where: {
      id: categoryId,
      organizationId,
      ...(requireActive ? { isActive: true } : {}),
    },
    select: { id: true, name: true, type: true },
  });

  if (!category) {
    throw new DomainError(
      "Categoria não encontrada ou inativa.",
      "INVALID_CATEGORY",
    );
  }

  if (category.type !== type) {
    throw new DomainError(
      "A categoria não corresponde ao tipo da transação.",
      "CATEGORY_TYPE_MISMATCH",
    );
  }

  return category;
}

function resolvePaidAt({
  status,
  paidAt,
  transactionDate,
  existingPaidAt,
}: {
  status: "PENDING" | "PAID";
  paidAt: string;
  transactionDate: string;
  existingPaidAt?: Date | null;
}): Date | null {
  if (status === "PENDING") {
    return null;
  }

  if (paidAt) {
    return parseCivilDateInstant(paidAt);
  }

  return existingPaidAt ?? parseCivilDateInstant(transactionDate);
}

export async function createTransactionForOrganization({
  organizationId,
  userId,
  input,
}: {
  organizationId: string;
  userId: string;
  input: CreateTransactionInput;
}) {
  await assertCanCreateTransaction(organizationId);

  const amountCents = parseAmountToCents(input.amount);

  if (amountCents === null) {
    throw new DomainError("Valor inválido.", "INVALID_AMOUNT");
  }

  const account = await validateAccount({
    organizationId,
    accountId: input.financialAccountId,
    requireActive: true,
  });

  const category = input.categoryId
    ? await validateCategory({
        organizationId,
        categoryId: input.categoryId,
        type: input.type,
        requireActive: true,
      })
    : null;

  const transactionDate = parseCivilDateInput(input.transactionDate);
  const dueDate = input.dueDate ? parseCivilDateInput(input.dueDate) : null;
  const paidAt = resolvePaidAt({
    status: input.status,
    paidAt: input.paidAt,
    transactionDate: input.transactionDate,
  });

  return prisma.$transaction(async (transaction) => {
    const created = await transaction.transaction.create({
      data: {
        organizationId,
        financialAccountId: account.id,
        categoryId: category?.id ?? null,
        description: input.description,
        amount: centsToDecimalString(amountCents),
        type: input.type,
        status: input.status,
        transactionDate,
        dueDate,
        paidAt,
        createdById: userId,
      },
    });

    await transaction.auditLog.create({
      data: {
        organizationId,
        userId,
        action: "transaction.create",
        entity: "Transaction",
        entityId: created.id,
        metadata: {
          description: created.description,
          amount: created.amount.toString(),
          type: created.type,
          status: created.status,
          accountId: account.id,
          categoryId: category?.id ?? null,
        },
      },
    });

    return created;
  });
}

export async function updateTransactionForOrganization({
  organizationId,
  userId,
  input,
}: {
  organizationId: string;
  userId: string;
  input: UpdateTransactionInput;
}) {
  const existing = await prisma.transaction.findFirst({
    where: { id: input.transactionId, organizationId },
    select: {
      id: true,
      description: true,
      amount: true,
      type: true,
      status: true,
      financialAccountId: true,
      categoryId: true,
      paidAt: true,
      cancelledAt: true,
    },
  });

  if (!existing) {
    throw new DomainError("Transação não encontrada.", "NOT_FOUND");
  }

  if (existing.status === "CANCELLED") {
    throw new DomainError(
      "Transações canceladas não podem ser editadas.",
      "TRANSACTION_CANCELLED",
    );
  }

  const amountCents = parseAmountToCents(input.amount);

  if (amountCents === null) {
    throw new DomainError("Valor inválido.", "INVALID_AMOUNT");
  }

  const account = await validateAccount({
    organizationId,
    accountId: input.financialAccountId,
    requireActive: input.financialAccountId !== existing.financialAccountId,
  });

  const category = input.categoryId
    ? await validateCategory({
        organizationId,
        categoryId: input.categoryId,
        type: input.type,
        requireActive: input.categoryId !== existing.categoryId,
      })
    : null;

  const transactionDate = parseCivilDateInput(input.transactionDate);
  const dueDate = input.dueDate ? parseCivilDateInput(input.dueDate) : null;
  const paidAt = resolvePaidAt({
    status: input.status,
    paidAt: input.paidAt,
    transactionDate: input.transactionDate,
    existingPaidAt: existing.paidAt,
  });

  return prisma.$transaction(async (transaction) => {
    const updated = await transaction.transaction.update({
      where: { id: existing.id },
      data: {
        financialAccountId: account.id,
        categoryId: category?.id ?? null,
        description: input.description,
        amount: centsToDecimalString(amountCents),
        type: input.type,
        status: input.status,
        transactionDate,
        dueDate,
        paidAt,
        cancelledAt: null,
        cancellationReason: null,
      },
    });

    await transaction.auditLog.create({
      data: {
        organizationId,
        userId,
        action: "transaction.update",
        entity: "Transaction",
        entityId: updated.id,
        metadata: {
          previousDescription: existing.description,
          description: updated.description,
          previousAmount: existing.amount.toString(),
          amount: updated.amount.toString(),
          previousStatus: existing.status,
          status: updated.status,
        },
      },
    });

    return updated;
  });
}

export async function markTransactionPaidForOrganization({
  organizationId,
  userId,
  transactionId,
}: {
  organizationId: string;
  userId: string;
  transactionId: string;
}) {
  const existing = await prisma.transaction.findFirst({
    where: { id: transactionId, organizationId },
    select: { id: true, status: true, description: true },
  });

  if (!existing) {
    throw new DomainError("Transação não encontrada.", "NOT_FOUND");
  }

  if (existing.status === "CANCELLED") {
    throw new DomainError(
      "Não é possível pagar uma transação cancelada.",
      "TRANSACTION_CANCELLED",
    );
  }

  if (existing.status === "PAID") {
    return existing;
  }

  const paidAt = new Date();

  return prisma.$transaction(async (transaction) => {
    const updated = await transaction.transaction.update({
      where: { id: existing.id },
      data: { status: "PAID", paidAt },
    });

    await transaction.auditLog.create({
      data: {
        organizationId,
        userId,
        action: "transaction.pay",
        entity: "Transaction",
        entityId: updated.id,
        metadata: {
          description: updated.description,
          amount: updated.amount.toString(),
          paidAt: paidAt.toISOString(),
        },
      },
    });

    return updated;
  });
}

export async function cancelTransactionForOrganization({
  organizationId,
  userId,
  transactionId,
  reason,
}: {
  organizationId: string;
  userId: string;
  transactionId: string;
  reason?: string;
}) {
  const existing = await prisma.transaction.findFirst({
    where: { id: transactionId, organizationId },
    select: { id: true, status: true, description: true },
  });

  if (!existing) {
    throw new DomainError("Transação não encontrada.", "NOT_FOUND");
  }

  if (existing.status === "CANCELLED") {
    throw new DomainError(
      "Esta transação já está cancelada.",
      "ALREADY_CANCELLED",
    );
  }

  const cancelledAt = new Date();

  return prisma.$transaction(async (transaction) => {
    const updated = await transaction.transaction.update({
      where: { id: existing.id },
      data: {
        status: "CANCELLED",
        cancelledAt,
        cancellationReason: reason?.trim() || null,
      },
    });

    await transaction.auditLog.create({
      data: {
        organizationId,
        userId,
        action: "transaction.cancel",
        entity: "Transaction",
        entityId: updated.id,
        metadata: {
          description: updated.description,
          amount: updated.amount.toString(),
          reason: reason?.trim() || null,
        },
      },
    });

    return updated;
  });
}

export async function getTransactionSummary(
  organizationId: string,
  where: Prisma.TransactionWhereInput,
) {
  const groups = await prisma.transaction.groupBy({
    by: ["type", "status"],
    where: { ...where, organizationId },
    _sum: { amount: true },
  });

  const totals = {
    realizedIncome: new Decimal(0),
    realizedExpense: new Decimal(0),
    pendingIncome: new Decimal(0),
    pendingExpense: new Decimal(0),
  };

  for (const group of groups) {
    const amount = group._sum.amount
      ? new Decimal(group._sum.amount.toString())
      : new Decimal(0);

    if (group.status === "PAID" && group.type === "INCOME") {
      totals.realizedIncome = totals.realizedIncome.plus(amount);
    } else if (group.status === "PAID" && group.type === "EXPENSE") {
      totals.realizedExpense = totals.realizedExpense.plus(amount);
    } else if (group.status === "PENDING" && group.type === "INCOME") {
      totals.pendingIncome = totals.pendingIncome.plus(amount);
    } else if (group.status === "PENDING" && group.type === "EXPENSE") {
      totals.pendingExpense = totals.pendingExpense.plus(amount);
    }
  }

  return {
    realizedIncome: totals.realizedIncome.toFixed(2),
    realizedExpense: totals.realizedExpense.toFixed(2),
    realizedResult: totals.realizedIncome
      .minus(totals.realizedExpense)
      .toFixed(2),
    pendingIncome: totals.pendingIncome.toFixed(2),
    pendingExpense: totals.pendingExpense.toFixed(2),
    pendingResult: totals.pendingIncome.minus(totals.pendingExpense).toFixed(2),
  };
}
