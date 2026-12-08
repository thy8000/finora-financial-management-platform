import { expect, test } from "@playwright/test";

import { login } from "./helpers/auth";
import {
  cleanupOrganizations,
  createUserWithOrganization,
  DEMO_EMAIL,
  DEMO_PASSWORD,
  isDatabaseAvailable,
  prisma,
} from "./helpers/db";

test.describe("planos e assinatura", () => {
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

  test("demo exibe o plano Pro e os limites", async ({ page }) => {
    await login(page, DEMO_EMAIL, DEMO_PASSWORD);
    await page.goto("/settings/billing");

    await expect(
      page.getByRole("heading", { name: "Assinatura" }),
    ).toBeVisible();
    await expect(page.getByText("Pro", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Demonstração", { exact: true })).toBeVisible();
    await expect(page.getByText("Uso do plano")).toBeVisible();
    await expect(page.getByText("Comparativo de planos")).toBeVisible();
    await expect(page.getByText("Clientes ativos")).toBeVisible();
  });

  test("Free não exporta PDF e vê o upgrade", async ({ page }) => {
    const suffix = Date.now();
    const trial = await createUserWithOrganization({
      email: `free-plan-${suffix}@finora.test`,
      name: "Usuário Free",
      organizationName: `Free Plan ${suffix}`,
    });

    try {
      await login(page, trial.user.email, "Senha1234");
      await page.goto("/settings/billing");

      await expect(
        page.getByText("Free", { exact: true }).first(),
      ).toBeVisible();
      await expect(page.getByText("Uso do plano")).toBeVisible();

      await page.goto("/reports/print?range=30");
      await expect(
        page.getByRole("heading", {
          name: "Relatório em PDF é um recurso Pro",
        }),
      ).toBeVisible();
    } finally {
      await cleanupOrganizations([trial.organization.id], [trial.user.id]);
    }
  });
});
