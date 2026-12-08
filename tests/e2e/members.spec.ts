import { expect, test } from "@playwright/test";

import { login } from "./helpers/auth";
import {
  addMembership,
  cleanupOrganizations,
  createUser,
  createUserWithOrganization,
  isDatabaseAvailable,
  prisma,
} from "./helpers/db";

test.describe("gestão de membros", () => {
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

  test("remove um membro da organização", async ({ page }) => {
    const suffix = Date.now();
    const owner = await createUserWithOrganization({
      email: `owner-remove-${suffix}@finora.test`,
      name: "Owner Remove",
      organizationName: `Org Remove ${suffix}`,
    });
    const member = await createUser({
      email: `member-remove-${suffix}@finora.test`,
      name: "Member Remove",
    });

    await addMembership({
      userId: member.id,
      organizationId: owner.organization.id,
      role: "MEMBER",
    });

    try {
      await login(page, owner.user.email, "Senha1234");
      await page.goto("/settings/members");

      const row = page.locator("li").filter({ hasText: member.email }).first();

      await expect(row).toBeVisible();

      page.on("dialog", async (dialog) => {
        await dialog.accept();
      });

      await row.getByRole("button", { name: "Remover" }).click();
      await expect(
        page.locator("li").filter({ hasText: member.email }),
      ).toHaveCount(0);
    } finally {
      await cleanupOrganizations(
        [owner.organization.id],
        [owner.user.id, member.id],
      );
    }
  });

  test("transfere a propriedade para outro membro", async ({ page }) => {
    const suffix = Date.now();
    const owner = await createUserWithOrganization({
      email: `owner-transfer-${suffix}@finora.test`,
      name: "Owner Transfer",
      organizationName: `Org Transfer ${suffix}`,
    });
    const member = await createUser({
      email: `member-transfer-${suffix}@finora.test`,
      name: "Member Transfer",
    });

    const membership = await addMembership({
      userId: member.id,
      organizationId: owner.organization.id,
      role: "MEMBER",
    });

    try {
      await login(page, owner.user.email, "Senha1234");
      await page.goto("/settings/members");

      page.on("dialog", async (dialog) => {
        await dialog.accept();
      });

      await page.selectOption("#new-owner", membership.id);
      await page
        .getByRole("button", { name: "Transferir propriedade" })
        .click();

      const memberRow = page
        .locator("li")
        .filter({ hasText: member.email })
        .first();

      await expect(memberRow.getByText("Proprietário")).toBeVisible({
        timeout: 10_000,
      });
    } finally {
      await cleanupOrganizations(
        [owner.organization.id],
        [owner.user.id, member.id],
      );
    }
  });
});
