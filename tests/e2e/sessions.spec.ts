import { expect, test } from "@playwright/test";

import { login } from "./helpers/auth";
import {
  cleanupOrganizations,
  createUserWithOrganization,
  isDatabaseAvailable,
  prisma,
} from "./helpers/db";

test.describe("segurança de sessões", () => {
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

  test("encerra todas as sessões e invalida o outro dispositivo", async ({
    browser,
  }) => {
    const suffix = Date.now();
    const email = `sessions-${suffix}@finora.test`;
    const password = "Senha1234";
    const { user, organization } = await createUserWithOrganization({
      email,
      name: "Usuário Sessões",
      password,
      organizationName: `Org Sessões ${suffix}`,
    });

    const contextA = await browser.newContext();
    const contextB = await browser.newContext();
    const pageA = await contextA.newPage();
    const pageB = await contextB.newPage();

    try {
      await login(pageA, email, password);
      await login(pageB, email, password);

      pageA.on("dialog", async (dialog) => {
        await dialog.accept();
      });

      await pageA.goto("/settings/security");
      await pageA
        .getByRole("button", { name: /Encerrar todas as sessões/i })
        .click();

      await expect(pageA).toHaveURL(/\/login\?revoked=1/);

      await pageB.goto("/dashboard");
      await expect(pageB).toHaveURL(/\/login/);
    } finally {
      await contextA.close();
      await contextB.close();
      await cleanupOrganizations([organization.id], [user.id]);
    }
  });
});
