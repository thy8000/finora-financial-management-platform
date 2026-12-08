import Decimal from "decimal.js";
import type { Prisma } from "@/generated/prisma/client";

import type {
  InvoiceFormInput,
  RegisterPaymentInput,
} from "@/features/invoices/schemas";
import {
  parseCivilDateInput,
  parseCivilDateInstant,
  todayCivilDate,
  toCivilDateInputValue,
} from "@/lib/date";
import { centsToDecimalString, parseAmountToCents } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import { DomainError } from "@/server/errors";
import { assertCanCreateTransaction } from "@/features/subscriptions/services";

function isSerializationFailure(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: string }).code === "P2034"
  );
}

async function generateInvoiceNumber(
  transaction: Prisma.TransactionClient,
  organizationId: string,
  year: string,
) {
  const organization = await transaction.organization.update({
    where: { id: organizationId },
    data: { invoiceSequence: { increment: 1 } },
    select: { invoiceSequence: true },
  });

  return `${year}-${String(organization.invoiceSequence).padStart(4, "0")}`;
}

export async function createInvoiceForOrganization({
  organizationId,
  userId,
  input,
}: {
  organizationId: string;
  userId: string;
  input: InvoiceFormInput;
}) {
  const customer = await prisma.customer.findFirst({
    where: {
      id: input.customerId,
      organizationId,
      archivedAt: null,
    },
    select: { id: true, name: true },
  });

  if (!customer) {
    throw new DomainError(
      "Cliente não encontrado ou arquivado.",
      "INVALID_CUSTOMER",
    );
  }

  const computedItems = input.items.map((item) => {
    const quantity = new Decimal(item.quantity.replace(",", "."));
    const unitPriceCents = parseAmountToCents(item.unitPrice);

    if (unitPriceCents === null) {
      throw new DomainError("Preço unitário inválido.", "INVALID_AMOUNT");
    }

    const unitPrice = new Decimal(unitPriceCents).div(100);
    const total = unitPrice
      .times(quantity)
      .toDecimalPlaces(2, Decimal.ROUND_HALF_UP);

    return {
      description: item.description,
      quantity: quantity.toFixed(3),
      unitPrice: unitPrice.toFixed(2),
      total: total.toFixed(2),
      totalDecimal: total,
    };
  });

  const subtotal = computedItems.reduce(
    (total, item) => total.plus(item.totalDecimal),
    new Decimal(0),
  );
  const discountCents = input.discount
    ? parseAmountToCents(input.discount, { allowZero: true })
    : 0;

  if (discountCents === null) {
    throw new DomainError("Desconto inválido.", "INVALID_DISCOUNT");
  }

  const discount = new Decimal(discountCents).div(100);

  if (discount.gt(subtotal)) {
    throw new DomainError(
      "O desconto não pode ser maior que o subtotal.",
      "INVALID_DISCOUNT",
    );
  }

  const total = subtotal.minus(discount);

  if (total.lte(0)) {
    throw new DomainError(
      "O total da cobrança deve ser maior que zero.",
      "INVALID_TOTAL",
    );
  }

  const issueDate = parseCivilDateInput(input.issueDate);
  const dueDate = parseCivilDateInput(input.dueDate);
  const year = input.issueDate.slice(0, 4);

  return prisma.$transaction(async (transaction) => {
    const number = await generateInvoiceNumber(
      transaction,
      organizationId,
      year,
    );

    const invoice = await transaction.invoice.create({
      data: {
        organizationId,
        customerId: customer.id,
        number,
        description: input.description || null,
        subtotal: subtotal.toFixed(2),
        discount: discount.toFixed(2),
        total: total.toFixed(2),
        amountPaid: "0.00",
        status: "PENDING",
        issueDate,
        dueDate,
        items: {
          create: computedItems.map((item, index) => ({
            description: item.description,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            total: item.total,
            sortOrder: index,
          })),
        },
      },
      select: { id: true, number: true, total: true },
    });

    await transaction.auditLog.create({
      data: {
        organizationId,
        userId,
        action: "invoice.create",
        entity: "Invoice",
        entityId: invoice.id,
        metadata: {
          number: invoice.number,
          customerId: customer.id,
          customerName: customer.name,
          total: invoice.total.toString(),
        },
      },
    });

    return invoice;
  });
}

export async function registerPaymentForOrganization({
  organizationId,
  userId,
  input,
}: {
  organizationId: string;
  userId: string;
  input: RegisterPaymentInput;
}) {
  const amountCents = parseAmountToCents(input.amount);

  if (amountCents === null) {
    throw new DomainError("Valor do pagamento inválido.", "INVALID_AMOUNT");
  }

  const account = await prisma.financialAccount.findFirst({
    where: {
      id: input.financialAccountId,
      organizationId,
      isActive: true,
    },
    select: { id: true },
  });

  if (!account) {
    throw new DomainError(
      "Conta não encontrada ou inativa.",
      "INVALID_ACCOUNT",
    );
  }

  const amount = new Decimal(amountCents).div(100);
  const amountString = centsToDecimalString(amountCents);
  const paidAtDate = parseCivilDateInput(input.paidAt);
  const paidAtInstant = parseCivilDateInstant(input.paidAt);

  await assertCanCreateTransaction(organizationId);

  const execute = () =>
    prisma.$transaction(
      async (transaction) => {
        // Serializa pagamentos concorrentes da mesma cobrança.
        await transaction.$queryRaw`
          SELECT "id" FROM "invoices"
          WHERE "id" = ${input.invoiceId}
            AND "organizationId" = ${organizationId}
          FOR UPDATE
        `;

        const existingPayment = await transaction.payment.findUnique({
          where: {
            organizationId_idempotencyKey: {
              organizationId,
              idempotencyKey: input.idempotencyKey,
            },
          },
          select: {
            id: true,
            transactionId: true,
            invoice: { select: { customerId: true } },
          },
        });

        if (existingPayment) {
          return {
            duplicate: true,
            paymentId: existingPayment.id,
            customerId: existingPayment.invoice.customerId,
          };
        }

        const invoice = await transaction.invoice.findFirst({
          where: { id: input.invoiceId, organizationId },
          select: {
            id: true,
            number: true,
            customerId: true,
            total: true,
            amountPaid: true,
            status: true,
          },
        });

        if (!invoice) {
          throw new DomainError("Cobrança não encontrada.", "NOT_FOUND");
        }

        if (invoice.status === "CANCELLED") {
          throw new DomainError(
            "Cobranças canceladas não podem receber pagamentos.",
            "INVOICE_CANCELLED",
          );
        }

        if (invoice.status === "PAID") {
          throw new DomainError(
            "Esta cobrança já está totalmente paga.",
            "INVOICE_ALREADY_PAID",
          );
        }

        const total = new Decimal(invoice.total.toString());
        const alreadyPaid = new Decimal(invoice.amountPaid.toString());
        const remaining = total.minus(alreadyPaid);

        if (amount.gt(remaining)) {
          throw new DomainError(
            "O pagamento ultrapassa o saldo restante da cobrança.",
            "PAYMENT_EXCEEDS_BALANCE",
          );
        }

        const newPaid = alreadyPaid.plus(amount);
        const fullyPaid = newPaid.eq(total);

        const financialTransaction = await transaction.transaction.create({
          data: {
            organizationId,
            financialAccountId: account.id,
            customerId: invoice.customerId,
            description: `Recebimento da cobrança ${invoice.number}`,
            amount: amountString,
            type: "INCOME",
            status: "PAID",
            transactionDate: paidAtDate,
            paidAt: paidAtInstant,
            createdById: userId,
          },
          select: { id: true },
        });

        const payment = await transaction.payment.create({
          data: {
            organizationId,
            invoiceId: invoice.id,
            financialAccountId: account.id,
            transactionId: financialTransaction.id,
            amount: amountString,
            paidAt: paidAtInstant,
            method: input.method,
            reference: input.reference || null,
            idempotencyKey: input.idempotencyKey,
            createdById: userId,
          },
          select: { id: true },
        });

        await transaction.invoice.update({
          where: { id: invoice.id },
          data: {
            amountPaid: newPaid.toFixed(2),
            status: fullyPaid ? "PAID" : "PARTIALLY_PAID",
            paidAt: fullyPaid ? paidAtInstant : null,
          },
        });

        await transaction.auditLog.create({
          data: {
            organizationId,
            userId,
            action: "payment.create",
            entity: "Payment",
            entityId: payment.id,
            metadata: {
              invoiceId: invoice.id,
              invoiceNumber: invoice.number,
              amount: amountString,
              method: input.method,
              fullyPaid,
            },
          },
        });

        await transaction.auditLog.create({
          data: {
            organizationId,
            userId,
            action: "invoice.pay",
            entity: "Invoice",
            entityId: invoice.id,
            metadata: {
              number: invoice.number,
              amountPaid: newPaid.toFixed(2),
              status: fullyPaid ? "PAID" : "PARTIALLY_PAID",
            },
          },
        });

        return {
          duplicate: false,
          paymentId: payment.id,
          customerId: invoice.customerId,
        };
      },
      { isolationLevel: "Serializable" },
    );

  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      return await execute();
    } catch (error) {
      if (isSerializationFailure(error) && attempt < 2) {
        continue;
      }

      throw error;
    }
  }

  throw new DomainError(
    "Não foi possível registrar o pagamento. Tente novamente.",
    "PAYMENT_RETRY_EXHAUSTED",
  );
}

export async function cancelInvoiceForOrganization({
  organizationId,
  userId,
  invoiceId,
}: {
  organizationId: string;
  userId: string;
  invoiceId: string;
}) {
  const invoice = await prisma.invoice.findFirst({
    where: { id: invoiceId, organizationId },
    select: {
      id: true,
      number: true,
      status: true,
      amountPaid: true,
      _count: { select: { payments: true } },
    },
  });

  if (!invoice) {
    throw new DomainError("Cobrança não encontrada.", "NOT_FOUND");
  }

  if (invoice.status === "CANCELLED") {
    throw new DomainError(
      "Esta cobrança já está cancelada.",
      "ALREADY_CANCELLED",
    );
  }

  if (
    invoice._count.payments > 0 ||
    new Decimal(invoice.amountPaid.toString()).gt(0)
  ) {
    throw new DomainError(
      "Cobranças com pagamentos não podem ser canceladas.",
      "INVOICE_HAS_PAYMENTS",
    );
  }

  return prisma.$transaction(async (transaction) => {
    const updated = await transaction.invoice.update({
      where: { id: invoice.id },
      data: { status: "CANCELLED", cancelledAt: new Date() },
    });

    await transaction.auditLog.create({
      data: {
        organizationId,
        userId,
        action: "invoice.cancel",
        entity: "Invoice",
        entityId: updated.id,
        metadata: { number: updated.number, total: updated.total.toString() },
      },
    });

    return updated;
  });
}

export async function getInvoiceDetail(
  organizationId: string,
  invoiceId: string,
) {
  return prisma.invoice.findFirst({
    where: { id: invoiceId, organizationId },
    include: {
      customer: {
        select: { id: true, name: true, email: true, document: true },
      },
      items: { orderBy: { sortOrder: "asc" } },
      payments: {
        include: {
          financialAccount: { select: { id: true, name: true } },
          createdBy: { select: { name: true, email: true } },
        },
        orderBy: { paidAt: "desc" },
      },
    },
  });
}

export async function getInvoiceSummary(organizationId: string) {
  const invoices = await prisma.invoice.findMany({
    where: { organizationId, status: { not: "CANCELLED" } },
    select: { total: true, amountPaid: true, dueDate: true, status: true },
  });

  const today = todayCivilDate();

  const totals = invoices.reduce(
    (accumulator, invoice) => {
      const total = new Decimal(invoice.total.toString());
      const paid = new Decimal(invoice.amountPaid.toString());
      const remaining = total.minus(paid);
      const overdue =
        (invoice.status === "PENDING" || invoice.status === "PARTIALLY_PAID") &&
        toCivilDateInputValue(invoice.dueDate) < today;

      return {
        issued: accumulator.issued.plus(total),
        received: accumulator.received.plus(paid),
        pending: accumulator.pending.plus(remaining),
        overdue: accumulator.overdue.plus(overdue ? remaining : 0),
      };
    },
    {
      issued: new Decimal(0),
      received: new Decimal(0),
      pending: new Decimal(0),
      overdue: new Decimal(0),
    },
  );

  return {
    issued: totals.issued.toFixed(2),
    received: totals.received.toFixed(2),
    pending: totals.pending.toFixed(2),
    overdue: totals.overdue.toFixed(2),
  };
}

export async function getInvoiceFormOptions(organizationId: string) {
  return prisma.customer.findMany({
    where: { organizationId, archivedAt: null },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });
}

export async function getPaymentFormOptions(organizationId: string) {
  return prisma.financialAccount.findMany({
    where: { organizationId, isActive: true },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });
}
