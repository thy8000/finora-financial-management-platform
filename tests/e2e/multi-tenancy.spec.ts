import { expect, test } from "@playwright/test";

import { login } from "./helpers/auth";
import {
  cleanupOrganizations,
  createOrganizationForUser,
  createUserWithOrganization,
  DEMO_EMAIL,
  DEMO_PASSWORD,
  getDemoContext,
  isDatabaseAvailable,
  prisma,
} from "./helpers/db";

test.describe("isolamento multi-tenant", () => {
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

  test("cookie apontando para outro tenant não concede acesso", async ({
    page,
    context,
  }) => {
    const demo = await getDemoContext();
    const suffix = Date.now();
    const tenant = await createUserWithOrganization({
      email: `tenant-${suffix}@finora.test`,
      organizationName: `Tenant ${suffix}`,
    });

    try {
      await login(page, DEMO_EMAIL, DEMO_PASSWORD);

      await context.addCookies([
        {
          name: "finora_org",
          value: tenant.organization.id,
          url: "http://localhost:3000",
        },
      ]);

      await page.goto("/dashboard");

      await expect(page.locator("header p").first()).toHaveText(
        demo.organization.name,
      );
    } finally {
      await cleanupOrganizations([tenant.organization.id], [tenant.user.id]);
    }
  });

  test("organização arquivada é ignorada na resolução da organização ativa", async ({
    page,
    context,
  }) => {
    const demo = await getDemoContext();
    const archivedOrganization = await createOrganizationForUser({
      userId: demo.user.id,
      name: `Org arquivada ${Date.now()}`,
      archived: true,
    });

    try {
      await login(page, DEMO_EMAIL, DEMO_PASSWORD);

      await context.addCookies([
        {
          name: "finora_org",
          value: archivedOrganization.id,
          url: "http://localhost:3000",
        },
      ]);

      await page.goto("/dashboard");

      await expect(page.locator("header p").first()).toHaveText(
        demo.organization.name,
      );
    } finally {
      await cleanupOrganizations([archivedOrganization.id]);
    }
  });
});
