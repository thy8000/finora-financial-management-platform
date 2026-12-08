import Decimal from "decimal.js";
import type { z } from "zod";

import type {
  createCustomerSchema,
  updateCustomerSchema,
} from "@/features/customers/schemas";
import { prisma } from "@/lib/prisma";
import { assertCanAddCustomer } from "@/features/subscriptions/services";
import { DomainError } from "@/server/errors";

type CreateCustomerInput = z.infer<typeof createCustomerSchema>;
type UpdateCustomerInput = z.infer<typeof updateCustomerSchema>;

export const CUSTOMERS_PAGE_SIZE = 20;

function customerData(input: CreateCustomerInput) {
  return {
    name: input.name,
    email: input.email ?? null,
    phone: input.phone ?? null,
    document: input.document ?? null,
    street: input.street ?? null,
    number: input.number ?? null,
    complement: input.complement ?? null,
    district: input.district ?? null,
    city: input.city ?? null,
    state: input.state ?? null,
    zipCode: input.zipCode ?? null,
    notes: input.notes ?? null,
    country: "BR",
  };
}

export async function getCustomersWithTotals({
  organizationId,
  page,
  q,
}: {
  organizationId: string;
  page: number;
  q?: string;
}) {
  const where = {
    organizationId,
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" as const } },
            { email: { contains: q, mode: "insensitive" as const } },
            { document: { contains: q } },
          ],
        }
      : {}),
  };

  const [items, total, totals] = await Promise.all([
    prisma.customer.findMany({
      where,
      orderBy: [
        { archivedAt: { sort: "asc", nulls: "first" } },
        { name: "asc" },
      ],
      skip: (page - 1) * CUSTOMERS_PAGE_SIZE,
      take: CUSTOMERS_PAGE_SIZE,
    }),
    prisma.customer.count({ where }),
    prisma.invoice.groupBy({
      by: ["customerId"],
      where: {
        organizationId,
        status: { not: "CANCELLED" },
      },
      _sum: { total: true, amountPaid: true },
    }),
  ]);

  const totalsByCustomer = new Map(
    totals.map((group) => [
      group.customerId,
      {
        total: group._sum.total
          ? new Decimal(group._sum.total.toString())
          : new Decimal(0),
        received: group._sum.amountPaid
          ? new Decimal(group._sum.amountPaid.toString())
          : new Decimal(0),
      },
    ]),
  );

  return {
    items: items.map((customer) => {
      const customerTotals = totalsByCustomer.get(customer.id) ?? {
        total: new Decimal(0),
        received: new Decimal(0),
      };

      return {
        ...customer,
        totalBilled: customerTotals.total.toFixed(2),
        totalReceived: customerTotals.received.toFixed(2),
        pending: customerTotals.total.minus(customerTotals.received).toFixed(2),
      };
    }),
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / CUSTOMERS_PAGE_SIZE)),
  };
}

export async function getCustomerOptions(organizationId: string) {
  return prisma.customer.findMany({
    where: { organizationId, archivedAt: null },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });
}

export async function createCustomerForOrganization({
  organizationId,
  userId,
  input,
}: {
  organizationId: string;
  userId: string;
  input: CreateCustomerInput;
}) {
  await assertCanAddCustomer(organizationId);

  return prisma.$transaction(async (transaction) => {
    const customer = await transaction.customer.create({
      data: {
        organizationId,
        ...customerData(input),
      },
    });

    await transaction.auditLog.create({
      data: {
        organizationId,
        userId,
        action: "customer.create",
        entity: "Customer",
        entityId: customer.id,
        metadata: {
          name: customer.name,
          email: customer.email,
          document: customer.document,
        },
      },
    });

    return customer;
  });
}

export async function updateCustomerForOrganization({
  organizationId,
  userId,
  input,
}: {
  organizationId: string;
  userId: string;
  input: UpdateCustomerInput;
}) {
  const customer = await prisma.customer.findFirst({
    where: { id: input.customerId, organizationId },
    select: { id: true, name: true },
  });

  if (!customer) {
    throw new DomainError("Cliente não encontrado.", "NOT_FOUND");
  }

  return prisma.$transaction(async (transaction) => {
    const updated = await transaction.customer.update({
      where: { id: customer.id },
      data: customerData(input),
    });

    await transaction.auditLog.create({
      data: {
        organizationId,
        userId,
        action: "customer.update",
        entity: "Customer",
        entityId: updated.id,
        metadata: {
          previousName: customer.name,
          name: updated.name,
          email: updated.email,
        },
      },
    });

    return updated;
  });
}

export async function toggleCustomerArchivedForOrganization({
  organizationId,
  userId,
  customerId,
  archived,
}: {
  organizationId: string;
  userId: string;
  customerId: string;
  archived: boolean;
}) {
  const customer = await prisma.customer.findFirst({
    where: { id: customerId, organizationId },
    select: { id: true, name: true },
  });

  if (!customer) {
    throw new DomainError("Cliente não encontrado.", "NOT_FOUND");
  }

  return prisma.$transaction(async (transaction) => {
    const updated = await transaction.customer.update({
      where: { id: customer.id },
      data: { archivedAt: archived ? new Date() : null },
    });

    await transaction.auditLog.create({
      data: {
        organizationId,
        userId,
        action: archived ? "customer.archive" : "customer.reactivate",
        entity: "Customer",
        entityId: updated.id,
        metadata: { name: updated.name },
      },
    });

    return updated;
  });
}

export async function getCustomerDetail(
  organizationId: string,
  customerId: string,
) {
  const customer = await prisma.customer.findFirst({
    where: { id: customerId, organizationId },
  });

  if (!customer) {
    return null;
  }

  const [invoices, transactions] = await Promise.all([
    prisma.invoice.findMany({
      where: { organizationId, customerId },
      select: {
        id: true,
        number: true,
        description: true,
        total: true,
        amountPaid: true,
        status: true,
        issueDate: true,
        dueDate: true,
      },
      orderBy: [{ dueDate: "desc" }, { createdAt: "desc" }],
    }),
    prisma.transaction.findMany({
      where: { organizationId, customerId },
      select: {
        id: true,
        description: true,
        amount: true,
        type: true,
        status: true,
        transactionDate: true,
      },
      orderBy: [{ transactionDate: "desc" }, { createdAt: "desc" }],
      take: 50,
    }),
  ]);

  const totals = invoices
    .filter((invoice) => invoice.status !== "CANCELLED")
    .reduce(
      (accumulator, invoice) => {
        const total = new Decimal(invoice.total.toString());
        const paid = new Decimal(invoice.amountPaid.toString());

        return {
          total: accumulator.total.plus(total),
          received: accumulator.received.plus(paid),
        };
      },
      { total: new Decimal(0), received: new Decimal(0) },
    );

  return {
    customer,
    invoices,
    transactions,
    totalBilled: totals.total.toFixed(2),
    totalReceived: totals.received.toFixed(2),
    pending: totals.total.minus(totals.received).toFixed(2),
  };
}
