import { expect, test } from "@playwright/test";

import {
  cleanupOrganizations,
  deleteUserById,
  isDatabaseAvailable,
  prisma,
} from "./helpers/db";

test.describe("autenticação e organizações", () => {
  test.beforeEach(async ({ request }) => {
    const available = await isDatabaseAvailable();
    const health = await request.get("/api/health");

    test.skip(
      !available || health.status() !== 200,
      "Banco de dados indisponível. Rode npm run db:setup, db:migrate e db:seed.",
    );
  });

  test.afterAll(async () => {
    await prisma?.$disconnect();
  });

  test("login com a conta de demonstração", async ({ page }) => {
    await page.goto("/login");

    await page.getByLabel("E-mail").fill("demo@finora.app");
    await page.getByLabel("Senha", { exact: true }).fill("Finora123!");
    await page.getByRole("button", { name: "Entrar" }).click();

    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.locator("header p").first()).toHaveText("Finora Demo");
  });

  test("cadastro, login e criação da primeira organização", async ({
    page,
  }) => {
    const unique = Date.now();
    const email = `e2e.${unique}@finora.demo`;
    const organizationName = `Organização E2E ${unique}`;

    try {
      await page.goto("/register");
      await page.getByLabel("Seu nome").fill("Usuário E2E");
      await page.getByLabel("E-mail").fill(email);
      await page.getByLabel("Senha", { exact: true }).fill("Senha1234");
      await page.getByLabel("Confirmar senha").fill("Senha1234");
      await page.getByRole("button", { name: "Criar conta" }).click();

      await expect(page).toHaveURL(/\/login\?registered=1/);

      await page.getByLabel("E-mail").fill(email);
      await page.getByLabel("Senha", { exact: true }).fill("Senha1234");
      await page.getByRole("button", { name: "Entrar" }).click();

      await expect(page).toHaveURL(/\/onboarding$/);
      await page.getByLabel("Nome da organização").fill(organizationName);
      await page.getByRole("button", { name: "Criar organização" }).click();

      await expect(page).toHaveURL(/\/dashboard$/);
      await expect(page.locator("header p").first()).toHaveText(
        organizationName,
      );
    } finally {
      const user = await prisma?.user.findUnique({
        where: { email },
        select: {
          id: true,
          memberships: { select: { organizationId: true } },
        },
      });

      if (user) {
        const organizationIds = user.memberships.map(
          (membership) => membership.organizationId,
        );

        if (organizationIds.length > 0) {
          await cleanupOrganizations(organizationIds, [user.id]);
        } else {
          await deleteUserById(user.id);
        }
      }
    }
  });
});
