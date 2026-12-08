import type { Prisma } from "@/generated/prisma/client";

import type { InvoiceFilters } from "@/features/invoices/schemas";
import { parseCivilDateInput, todayCivilDate } from "@/lib/date";
import { prisma } from "@/lib/prisma";

export const INVOICES_PAGE_SIZE = 20;

export function buildInvoiceWhere(
  organizationId: string,
  filters: InvoiceFilters,
  today = todayCivilDate(),
): Prisma.InvoiceWhereInput {
  const where: Prisma.InvoiceWhereInput = { organizationId };

  if (filters.status === "OVERDUE") {
    where.status = { in: ["PENDING", "PARTIALLY_PAID"] };
    where.dueDate = { lt: parseCivilDateInput(today) };
  } else if (filters.status) {
    where.status = filters.status;
  }

  if (filters.customerId) {
    where.customerId = filters.customerId;
  }

  if (filters.from || filters.to) {
    where.dueDate = {
      ...(filters.from ? { gte: parseCivilDateInput(filters.from) } : {}),
      ...(filters.to ? { lte: parseCivilDateInput(filters.to) } : {}),
    };
  }

  if (filters.q) {
    where.OR = [
      { number: { contains: filters.q, mode: "insensitive" } },
      { description: { contains: filters.q, mode: "insensitive" } },
      { customer: { name: { contains: filters.q, mode: "insensitive" } } },
    ];
  }

  return where;
}

export async function listInvoicesForOrganization({
  organizationId,
  filters,
}: {
  organizationId: string;
  filters: InvoiceFilters;
}) {
  const where = buildInvoiceWhere(organizationId, filters);
  const page = filters.page;

  const [items, total] = await Promise.all([
    prisma.invoice.findMany({
      where,
      include: {
        customer: { select: { id: true, name: true } },
      },
      orderBy: [{ dueDate: "desc" }, { createdAt: "desc" }],
      skip: (page - 1) * INVOICES_PAGE_SIZE,
      take: INVOICES_PAGE_SIZE,
    }),
    prisma.invoice.count({ where }),
  ]);

  return {
    items,
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / INVOICES_PAGE_SIZE)),
  };
}

export async function getInvoiceFilterOptions(organizationId: string) {
  return prisma.customer.findMany({
    where: { organizationId },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });
}
