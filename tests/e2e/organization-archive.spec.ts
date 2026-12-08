import { expect, test } from "@playwright/test";

import { login } from "./helpers/auth";
import {
  cleanupOrganizations,
  createUserWithOrganization,
  isDatabaseAvailable,
  prisma,
} from "./helpers/db";

test.describe("arquivamento de organização", () => {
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

  test("arquiva a organização e redireciona para o onboarding", async ({
    page,
  }) => {
    const suffix = Date.now();
    const organizationName = `Org Archive ${suffix}`;
    const { user, organization } = await createUserWithOrganization({
      email: `archive-${suffix}@finora.test`,
      name: "Usuário Archive",
      organizationName,
    });

    try {
      await login(page, user.email, "Senha1234");
      await page.goto("/settings/organization");

      page.on("dialog", async (dialog) => {
        await dialog.accept();
      });

      await page.getByLabel(/Digite/).fill(organizationName);
      await page.getByRole("button", { name: "Arquivar organização" }).click();

      await expect(page).toHaveURL(/\/onboarding$/);
    } finally {
      await cleanupOrganizations([organization.id], [user.id]);
    }
  });
});
