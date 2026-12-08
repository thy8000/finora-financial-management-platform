import { expect, test } from "@playwright/test";

import { login } from "./helpers/auth";
import {
  DEMO_EMAIL,
  DEMO_PASSWORD,
  getDemoContext,
  isDatabaseAvailable,
  prisma,
} from "./helpers/db";

test.describe("clientes e cobranças", () => {
  test.beforeEach(async ({ request }) => {
    const available = await isDatabaseAvailable();
    const health = await request.get("/api/health");

    test.skip(
      !available || health.status() !== 200,
      "Banco de dados indisponível para os testes E2E.",
    );
  });

  test.afterAll(async () => {
    await prisma?.$disconnect();
  });

  test("cria cliente, cobrança, pagamento parcial e total", async ({
    page,
  }) => {
    const demo = await getDemoContext();
    const suffix = Date.now();
    const customerName = `Cliente Billing E2E ${suffix}`;
    const customerEmail = `billing-${suffix}@finora.test`;

    try {
      await login(page, DEMO_EMAIL, DEMO_PASSWORD);

      await page.goto("/customers/new");
      await page.locator("#name").fill(customerName);
      await page.locator("#email").fill(customerEmail);
      await page.locator("#document").fill("11.222.333/0001-81");
      await page.locator("#city").fill("São Paulo");
      await page.locator("#state").fill("SP");
      await page.locator("#zipCode").fill("01000-000");
      await page.getByRole("button", { name: "Criar cliente" }).click();

      await expect(page).toHaveURL(/\/customers$/);
      await expect(
        page.getByText(customerName, { exact: false }).first(),
      ).toBeVisible();

      await page.goto("/invoices/new");
      await page.locator("#customerId").selectOption({ label: customerName });
      await page.locator("#item-0-description").fill("Landing page E2E");
      await page.locator("#item-0-quantity").fill("1");
      await page.locator("#item-0-unitPrice").fill("100,00");
      await page.locator("#discount").fill("10,00");
      await page.getByRole("button", { name: "Criar cobrança" }).click();

      await expect(page).toHaveURL(/\/invoices\/[0-9a-f-]+$/);
      await expect(
        page.getByRole("heading", { name: /Cobrança \d{4}-\d{4}/ }),
      ).toBeVisible();
      await expect(
        page.getByText("Pendente", { exact: true }).first(),
      ).toBeVisible();
      await expect(page.getByText("R$ 90,00").first()).toBeVisible();

      await page.locator("#payment-amount").fill("40,00");
      await page.getByRole("button", { name: "Registrar pagamento" }).click();

      await expect(
        page.getByText("Parcialmente paga", { exact: true }).first(),
      ).toBeVisible();
      await expect(page.getByText("R$ 40,00").first()).toBeVisible();
      await expect(page.getByText("R$ 50,00").first()).toBeVisible();

      // O formulário remonta com o saldo restante (50,00).
      await page.getByRole("button", { name: "Registrar pagamento" }).click();

      await expect(
        page.getByText("Paga", { exact: true }).first(),
      ).toBeVisible();
      await expect(
        page.getByText("Cobrança totalmente paga", { exact: false }),
      ).toBeVisible();
      await expect(
        page.getByRole("button", { name: "Registrar pagamento" }),
      ).toHaveCount(0);

      const customer = await prisma?.customer.findFirst({
        where: {
          organizationId: demo.organization.id,
          email: customerEmail,
        },
        select: { id: true },
      });

      if (!customer) {
        throw new Error("Cliente criado não encontrado.");
      }

      await page.goto(`/customers/${customer.id}`);
      await expect(page.getByText("R$ 90,00").first()).toBeVisible();
      await expect(
        page.getByText("Paga", { exact: false }).first(),
      ).toBeVisible();
    } finally {
      const customer = await prisma?.customer.findFirst({
        where: {
          organizationId: demo.organization.id,
          email: customerEmail,
        },
        select: { id: true },
      });

      if (customer) {
        const invoices = await prisma?.invoice.findMany({
          where: { customerId: customer.id },
          select: { id: true },
        });
        const invoiceIds = invoices?.map((invoice) => invoice.id) ?? [];

        const payments = await prisma?.payment.findMany({
          where: { invoiceId: { in: invoiceIds } },
          select: { id: true, transactionId: true },
        });
        const paymentIds = payments?.map((payment) => payment.id) ?? [];
        const transactionIds =
          payments
            ?.map((payment) => payment.transactionId)
            .filter((id): id is string => Boolean(id)) ?? [];

        await prisma?.payment.deleteMany({
          where: { invoiceId: { in: invoiceIds } },
        });
        await prisma?.transaction.deleteMany({
          where: { id: { in: transactionIds } },
        });
        await prisma?.invoiceItem.deleteMany({
          where: { invoiceId: { in: invoiceIds } },
        });
        await prisma?.invoice.deleteMany({
          where: { id: { in: invoiceIds } },
        });
        await prisma?.customer.delete({ where: { id: customer.id } });
        await prisma?.auditLog.deleteMany({
          where: {
            entityId: {
              in: [
                ...invoiceIds,
                ...paymentIds,
                ...transactionIds,
                customer.id,
              ],
            },
          },
        });
      }
    }
  });
});
