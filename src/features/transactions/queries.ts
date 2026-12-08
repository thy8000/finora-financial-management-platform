import type { Prisma } from "@/generated/prisma/client";

import type { TransactionFilters } from "@/features/transactions/schemas";
import { parseCivilDateInput, todayCivilDate } from "@/lib/date";
import { prisma } from "@/lib/prisma";

export const TRANSACTIONS_PAGE_SIZE = 20;

export function buildTransactionWhere(
  organizationId: string,
  filters: TransactionFilters,
  today = todayCivilDate(),
): Prisma.TransactionWhereInput {
  const where: Prisma.TransactionWhereInput = { organizationId };

  if (filters.type) {
    where.type = filters.type;
  }

  if (filters.status === "OVERDUE") {
    where.status = "PENDING";
    where.dueDate = { lt: parseCivilDateInput(today) };
  } else if (filters.status) {
    where.status = filters.status;
  }

  if (filters.accountId) {
    where.financialAccountId = filters.accountId;
  }

  if (filters.categoryId) {
    where.categoryId = filters.categoryId;
  }

  if (filters.from || filters.to) {
    where.transactionDate = {
      ...(filters.from ? { gte: parseCivilDateInput(filters.from) } : {}),
      ...(filters.to ? { lte: parseCivilDateInput(filters.to) } : {}),
    };
  }

  if (filters.q) {
    where.description = { contains: filters.q, mode: "insensitive" };
  }

  return where;
}

export async function listTransactionsForOrganization({
  organizationId,
  filters,
}: {
  organizationId: string;
  filters: TransactionFilters;
}) {
  const where = buildTransactionWhere(organizationId, filters);
  const page = filters.page;
  const skip = (page - 1) * TRANSACTIONS_PAGE_SIZE;

  const [items, total] = await Promise.all([
    prisma.transaction.findMany({
      where,
      include: {
        financialAccount: { select: { id: true, name: true } },
        category: { select: { id: true, name: true, color: true } },
      },
      orderBy: [{ transactionDate: "desc" }, { createdAt: "desc" }],
      skip,
      take: TRANSACTIONS_PAGE_SIZE,
    }),
    prisma.transaction.count({ where }),
  ]);

  return {
    items,
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / TRANSACTIONS_PAGE_SIZE)),
  };
}

export async function getTransactionFilterOptions(organizationId: string) {
  const [accounts, categories] = await Promise.all([
    prisma.financialAccount.findMany({
      where: { organizationId },
      select: { id: true, name: true, isActive: true },
      orderBy: [{ isActive: "desc" }, { name: "asc" }],
    }),
    prisma.category.findMany({
      where: { organizationId },
      select: { id: true, name: true, type: true, isActive: true },
      orderBy: [{ type: "asc" }, { name: "asc" }],
    }),
  ]);

  return { accounts, categories };
}

export async function getTransactionFormOptions(
  organizationId: string,
  current?: { accountId?: string | null; categoryId?: string | null },
) {
  const [accounts, categories] = await Promise.all([
    prisma.financialAccount.findMany({
      where: {
        organizationId,
        OR: [
          { isActive: true },
          ...(current?.accountId ? [{ id: current.accountId }] : []),
        ],
      },
      select: { id: true, name: true, isActive: true },
      orderBy: [{ isActive: "desc" }, { name: "asc" }],
    }),
    prisma.category.findMany({
      where: {
        organizationId,
        OR: [
          { isActive: true },
          ...(current?.categoryId ? [{ id: current.categoryId }] : []),
        ],
      },
      select: { id: true, name: true, type: true, isActive: true, color: true },
      orderBy: [{ type: "asc" }, { name: "asc" }],
    }),
  ]);

  return { accounts, categories };
}

export async function getTransactionDetail(
  organizationId: string,
  transactionId: string,
) {
  return prisma.transaction.findFirst({
    where: { id: transactionId, organizationId },
    include: {
      financialAccount: { select: { id: true, name: true } },
      category: { select: { id: true, name: true, color: true } },
      createdBy: { select: { id: true, name: true, email: true } },
    },
  });
}
