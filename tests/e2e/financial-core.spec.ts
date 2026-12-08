import { expect, test } from "@playwright/test";

import { login } from "./helpers/auth";
import {
  DEMO_EMAIL,
  DEMO_PASSWORD,
  getDemoContext,
  isDatabaseAvailable,
  prisma,
} from "./helpers/db";

test.describe("núcleo financeiro", () => {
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

  test("cria uma conta financeira", async ({ page }) => {
    const demo = await getDemoContext();
    const name = `Conta E2E ${Date.now()}`;

    try {
      await login(page, DEMO_EMAIL, DEMO_PASSWORD);
      await page.goto("/accounts/new");

      await page.getByLabel("Nome da conta").fill(name);
      await page.selectOption("#type", "CHECKING");
      await page.getByLabel("Saldo inicial (BRL)").fill("0,00");
      await page.getByRole("button", { name: "Criar conta" }).click();

      await expect(page).toHaveURL(/\/accounts$/);
      await expect(
        page.getByText(name, { exact: false }).first(),
      ).toBeVisible();
    } finally {
      await prisma?.financialAccount.deleteMany({
        where: { organizationId: demo.organization.id, name },
      });
    }
  });

  test("cria uma categoria", async ({ page }) => {
    const demo = await getDemoContext();
    const name = `Categoria E2E ${Date.now()}`;

    try {
      await login(page, DEMO_EMAIL, DEMO_PASSWORD);
      await page.goto("/categories/new");

      await page.getByLabel("Nome da categoria").fill(name);
      await page.selectOption("#type", "EXPENSE");
      await page.getByRole("button", { name: "Criar categoria" }).click();

      await expect(page).toHaveURL(/\/categories$/);
      await expect(
        page.getByText(name, { exact: false }).first(),
      ).toBeVisible();
    } finally {
      await prisma?.category.deleteMany({
        where: { organizationId: demo.organization.id, name },
      });
    }
  });

  test("cria, paga, cancela e filtra uma transação", async ({ page }) => {
    const demo = await getDemoContext();
    const description = `Transação E2E ${Date.now()}`;

    try {
      await login(page, DEMO_EMAIL, DEMO_PASSWORD);
      await page.goto("/transactions/new");

      await page.selectOption("#type", "INCOME");
      await page.getByLabel("Descrição").fill(description);
      await page.getByLabel("Valor (BRL)").fill("123,45");
      await page.selectOption("#categoryId", { label: "Serviços" });
      await page.getByRole("button", { name: "Criar transação" }).click();

      await expect(page).toHaveURL(/\/transactions$/);

      const row = page.locator("li").filter({ hasText: description }).first();
      await expect(row).toBeVisible();
      await expect(row.getByText("Pendente")).toBeVisible();

      await row.getByRole("link", { name: description }).click();
      await expect(page).toHaveURL(/\/transactions\/[0-9a-f-]+$/);
      await expect(
        page.getByRole("heading", { name: description }),
      ).toBeVisible();
      await expect(page.getByText("R$ 123,45")).toBeVisible();

      await page.goto("/transactions");
      const transactionRow = page
        .locator("li")
        .filter({ hasText: description })
        .first();

      page.on("dialog", async (dialog) => {
        await dialog.accept();
      });

      await transactionRow
        .getByRole("button", { name: "Marcar como paga" })
        .click();
      await expect(transactionRow.getByText("Pago")).toBeVisible();
      await expect(transactionRow.getByText("Atrasada")).toHaveCount(0);

      await transactionRow
        .getByRole("button", { name: "Cancelar transação" })
        .click();
      await expect(transactionRow.getByText("Cancelado")).toBeVisible();

      await page.getByLabel("Buscar").fill(description);
      await page.getByRole("button", { name: "Filtrar" }).click();

      await expect(page).toHaveURL(/q=/);
      await expect(
        page.locator("li").filter({ hasText: description }).first(),
      ).toBeVisible();
    } finally {
      const transaction = await prisma?.transaction.findFirst({
        where: {
          organizationId: demo.organization.id,
          description,
        },
        select: { id: true },
      });

      if (transaction) {
        await prisma?.auditLog.deleteMany({
          where: { entityId: transaction.id },
        });
        await prisma?.transaction.delete({ where: { id: transaction.id } });
      }
    }
  });
});
