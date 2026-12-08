import { expect, test } from "@playwright/test";

import { login } from "./helpers/auth";
import { DEMO_EMAIL, DEMO_PASSWORD, isDatabaseAvailable } from "./helpers/db";

test.describe("dashboard e relatórios", () => {
  test.beforeEach(async ({ request }) => {
    const available = await isDatabaseAvailable();
    const health = await request.get("/api/health");

    test.skip(
      !available || health.status() !== 200,
      "Banco de dados indisponível para os testes E2E.",
    );
  });

  test("dashboard mostra cards, gráficos e filtro de período", async ({
    page,
  }) => {
    await login(page, DEMO_EMAIL, DEMO_PASSWORD);

    await expect(page.getByText("Saldo atual")).toBeVisible();
    await expect(page.getByText("Receitas realizadas")).toBeVisible();
    await expect(page.getByText("Contas a pagar")).toBeVisible();
    await expect(page.getByText("Contas a receber")).toBeVisible();
    await expect(
      page.getByText("Receitas vs. despesas", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText("Despesas por categoria").first(),
    ).toBeVisible();
    await expect(page.getByText("Receitas por cliente")).toBeVisible();

    await page.getByLabel("Período").selectOption("7");
    await page.getByRole("button", { name: "Aplicar" }).click();
    await expect(page).toHaveURL(/range=7/);
  });

  test("relatórios exportam CSV e abrem a versão de impressão/PDF", async ({
    page,
  }) => {
    await login(page, DEMO_EMAIL, DEMO_PASSWORD);
    await page.goto("/reports");

    await expect(
      page.getByRole("heading", { name: "Relatórios" }),
    ).toBeVisible();
    await expect(
      page.getByText("Fluxo de caixa realizado e previsto"),
    ).toBeVisible();
    await expect(
      page.getByText("Despesas por categoria").first(),
    ).toBeVisible();

    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("link", { name: "Exportar CSV" }).click();
    const download = await downloadPromise;

    expect(download.suggestedFilename()).toMatch(/^finora-transacoes-.*\.csv$/);

    const [printPage] = await Promise.all([
      page.context().waitForEvent("page"),
      page.getByRole("link", { name: "Exportar PDF" }).click(),
    ]);

    await printPage.waitForLoadState("networkidle");
    await expect(
      printPage.getByRole("heading", { name: "Relatório financeiro" }),
    ).toBeVisible();
    await expect(
      printPage.getByRole("button", { name: "Imprimir / Salvar PDF" }),
    ).toBeVisible();
    await printPage.close();
  });
});
