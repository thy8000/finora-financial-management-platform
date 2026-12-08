import { randomUUID } from "node:crypto";

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import {
  cancelInvoiceForOrganization,
  createInvoiceForOrganization,
  getInvoiceDetail,
  registerPaymentForOrganization,
} from "@/features/invoices/services";
import { addDaysToCivilDate, todayCivilDate } from "@/lib/date";
import { DomainError } from "@/server/errors";

import {
  cleanupOrganizations,
  createOrganizationForUser,
  createUser,
  isDatabaseAvailable,
  prisma,
} from "./helpers/db";

const databaseAvailable = await isDatabaseAvailable();

describe.skipIf(!databaseAvailable)("cobranças e pagamentos", () => {
  const suffix = randomUUID().slice(0, 8);
  let userId = "";
  let organizationId = "";
  let otherOrganizationId = "";
  let customerId = "";
  let otherCustomerId = "";
  let accountId = "";
  let otherAccountId = "";

  const issueDate = todayCivilDate();
  const dueDate = addDaysToCivilDate(issueDate, 30);

  beforeAll(async () => {
    if (!prisma) {
      return;
    }

    const user = await createUser({ email: `billing-${suffix}@finora.test` });
    userId = user.id;

    const organization = await createOrganizationForUser({
      userId,
      name: `Billing ${suffix}`,
    });
    organizationId = organization.id;

    const otherOrganization = await createOrganizationForUser({
      userId,
      name: `Billing Other ${suffix}`,
    });
    otherOrganizationId = otherOrganization.id;

    const [customer, otherCustomer, account, otherAccount] = await Promise.all([
      prisma.customer.create({
        data: { organizationId, name: "Cliente Billing" },
      }),
      prisma.customer.create({
        data: { organizationId: otherOrganizationId, name: "Cliente Outro" },
      }),
      prisma.financialAccount.create({
        data: {
          organizationId,
          name: "Conta Billing",
          type: "CHECKING",
          initialBalance: "0.00",
        },
      }),
      prisma.financialAccount.create({
        data: {
          organizationId: otherOrganizationId,
          name: "Conta Outra",
          type: "CHECKING",
          initialBalance: "0.00",
        },
      }),
    ]);

    customerId = customer.id;
    otherCustomerId = otherCustomer.id;
    accountId = account.id;
    otherAccountId = otherAccount.id;
  });

  afterAll(async () => {
    await cleanupOrganizations([organizationId, otherOrganizationId], [userId]);
    await prisma?.$disconnect();
  });

  async function createInvoice(
    items: Array<{ quantity: string; unitPrice: string }>,
    discount = "",
  ) {
    return createInvoiceForOrganization({
      organizationId,
      userId,
      input: {
        customerId,
        description: "Cobrança de teste",
        issueDate,
        dueDate,
        discount,
        items: items.map((item) => ({
          description: "Item de teste",
          quantity: item.quantity,
          unitPrice: item.unitPrice,
        })),
      },
    });
  }

  function paymentInput(
    invoiceId: string,
    amount: string,
    idempotencyKey = randomUUID(),
    financialAccountId = accountId,
  ) {
    return {
      invoiceId,
      amount,
      paidAt: issueDate,
      method: "PIX" as const,
      financialAccountId,
      reference: "",
      idempotencyKey,
    };
  }

  it("calcula itens, subtotal, desconto e total", async () => {
    const invoice = await createInvoice(
      [
        { quantity: "2", unitPrice: "50,00" },
        { quantity: "1", unitPrice: "100,00" },
      ],
      "10,00",
    );

    const detail = await getInvoiceDetail(organizationId, invoice.id);

    expect(detail?.subtotal.toString()).toBe("200");
    expect(detail?.discount.toString()).toBe("10");
    expect(detail?.total.toString()).toBe("190");
    expect(detail?.status).toBe("PENDING");
    expect(detail?.items).toHaveLength(2);
    expect(detail?.number).toMatch(/^\d{4}-\d{4}$/);
  });

  it("registra pagamento parcial e é idempotente", async () => {
    const invoice = await createInvoice([
      { quantity: "1", unitPrice: "100,00" },
    ]);
    const key = randomUUID();

    const first = await registerPaymentForOrganization({
      organizationId,
      userId,
      input: paymentInput(invoice.id, "40,00", key),
    });
    const duplicate = await registerPaymentForOrganization({
      organizationId,
      userId,
      input: paymentInput(invoice.id, "40,00", key),
    });

    expect(first.duplicate).toBe(false);
    expect(duplicate.duplicate).toBe(true);

    const detail = await getInvoiceDetail(organizationId, invoice.id);
    expect(detail?.amountPaid.toString()).toBe("40");
    expect(detail?.status).toBe("PARTIALLY_PAID");
    expect(detail?.payments).toHaveLength(1);

    const transactionCount = await prisma?.transaction.count({
      where: {
        organizationId,
        customerId,
        description: { contains: detail?.number ?? "" },
      },
    });
    expect(transactionCount).toBe(1);
  });

  it("conclui pagamento total e bloqueia excesso", async () => {
    const invoice = await createInvoice([
      { quantity: "1", unitPrice: "100,00" },
    ]);

    await registerPaymentForOrganization({
      organizationId,
      userId,
      input: paymentInput(invoice.id, "40,00"),
    });

    await expect(
      registerPaymentForOrganization({
        organizationId,
        userId,
        input: paymentInput(invoice.id, "100,00"),
      }),
    ).rejects.toMatchObject<Partial<DomainError>>({
      code: "PAYMENT_EXCEEDS_BALANCE",
    });

    await registerPaymentForOrganization({
      organizationId,
      userId,
      input: paymentInput(invoice.id, "60,00"),
    });

    const detail = await getInvoiceDetail(organizationId, invoice.id);
    expect(detail?.amountPaid.toString()).toBe("100");
    expect(detail?.status).toBe("PAID");
    expect(detail?.payments).toHaveLength(2);
  });

  it("serializa pagamentos concorrentes sem duplicar receita", async () => {
    const invoice = await createInvoice([
      { quantity: "1", unitPrice: "100,00" },
    ]);

    const results = await Promise.allSettled([
      registerPaymentForOrganization({
        organizationId,
        userId,
        input: paymentInput(invoice.id, "60,00"),
      }),
      registerPaymentForOrganization({
        organizationId,
        userId,
        input: paymentInput(invoice.id, "60,00"),
      }),
    ]);

    const fulfilled = results.filter((result) => result.status === "fulfilled");
    const rejected = results.filter((result) => result.status === "rejected");

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);

    const detail = await getInvoiceDetail(organizationId, invoice.id);
    expect(detail?.amountPaid.toString()).toBe("60");
    expect(detail?.status).toBe("PARTIALLY_PAID");
    expect(detail?.payments).toHaveLength(1);
  });

  it("bloqueia cancelamento de cobrança com pagamento", async () => {
    const invoice = await createInvoice([
      { quantity: "1", unitPrice: "50,00" },
    ]);

    await registerPaymentForOrganization({
      organizationId,
      userId,
      input: paymentInput(invoice.id, "10,00"),
    });

    await expect(
      cancelInvoiceForOrganization({
        organizationId,
        userId,
        invoiceId: invoice.id,
      }),
    ).rejects.toMatchObject<Partial<DomainError>>({
      code: "INVOICE_HAS_PAYMENTS",
    });
  });

  it("rejeita cliente e conta de outra organização", async () => {
    await expect(
      createInvoiceForOrganization({
        organizationId,
        userId,
        input: {
          customerId: otherCustomerId,
          description: "Cross-tenant",
          issueDate,
          dueDate,
          discount: "",
          items: [
            {
              description: "Item",
              quantity: "1",
              unitPrice: "10,00",
            },
          ],
        },
      }),
    ).rejects.toMatchObject<Partial<DomainError>>({
      code: "INVALID_CUSTOMER",
    });

    const invoice = await createInvoice([
      { quantity: "1", unitPrice: "10,00" },
    ]);

    await expect(
      registerPaymentForOrganization({
        organizationId,
        userId,
        input: paymentInput(invoice.id, "10,00", randomUUID(), otherAccountId),
      }),
    ).rejects.toMatchObject<Partial<DomainError>>({
      code: "INVALID_ACCOUNT",
    });
  });
});
