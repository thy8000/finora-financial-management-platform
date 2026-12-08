import { randomBytes } from "node:crypto";

import { expect, test } from "@playwright/test";

import { login } from "./helpers/auth";
import {
  createInvitation,
  deleteUserById,
  DEMO_EMAIL,
  DEMO_PASSWORD,
  getDemoContext,
  isDatabaseAvailable,
  prisma,
} from "./helpers/db";

test.describe("convites de membros", () => {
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

  test("aceita um convite e entra na organização", async ({ page }) => {
    const demo = await getDemoContext();
    const suffix = Date.now();
    const email = `invite-accept-${suffix}@finora.test`;
    const password = "Senha1234";
    const token = randomBytes(32).toString("base64url");

    await page.goto("/register");
    await page.getByLabel("Seu nome").fill("Convidado E2E");
    await page.getByLabel("E-mail").fill(email);
    await page.getByLabel("Senha", { exact: true }).fill(password);
    await page.getByLabel("Confirmar senha").fill(password);
    await page.getByRole("button", { name: "Criar conta" }).click();
    await expect(page).toHaveURL(/\/login\?registered=1/);

    await login(page, email, password, /\/onboarding$/);

    const invitee = await prisma?.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (!invitee) {
      throw new Error("Usuário convidado não encontrado.");
    }

    await createInvitation({
      organizationId: demo.organization.id,
      invitedById: demo.user.id,
      email,
      token,
      role: "MEMBER",
    });

    try {
      await page.goto(`/invitations/accept?token=${token}`);

      await expect(
        page.getByRole("heading", {
          name: `Convite para ${demo.organization.name}`,
        }),
      ).toBeVisible();

      await page.getByRole("button", { name: "Aceitar convite" }).click();

      await expect(page).toHaveURL(/\/dashboard$/);
      await expect(page.locator("header p").first()).toHaveText(
        demo.organization.name,
      );
    } finally {
      await prisma?.membership.deleteMany({
        where: {
          userId: invitee.id,
          organizationId: demo.organization.id,
        },
      });
      await prisma?.invitation.deleteMany({ where: { email } });
      await deleteUserById(invitee.id);
    }
  });

  test("reenvia e cancela um convite, registrando auditoria", async ({
    page,
  }) => {
    const suffix = Date.now();
    const email = `invite-cancel-${suffix}@finora.test`;

    await login(page, DEMO_EMAIL, DEMO_PASSWORD);
    await page.goto("/settings/members");

    await page.getByLabel("E-mail do convidado").fill(email);
    await page.getByRole("button", { name: "Enviar convite" }).click();

    await expect(
      page.getByText(`${email} foi convidado`, { exact: false }),
    ).toBeVisible();

    const row = page.locator("li").filter({ hasText: email }).first();

    await row.getByRole("button", { name: "Reenviar" }).click();
    await expect(row.getByText(/Convite reenviado/i)).toBeVisible();

    await row.getByRole("button", { name: "Cancelar" }).click();
    await expect(page.locator("li").filter({ hasText: email })).toHaveCount(0);

    await page.goto("/settings/audit");
    await expect(
      page.getByText("Convite cancelado", { exact: false }).first(),
    ).toBeVisible();

    await prisma?.invitation.deleteMany({ where: { email } });
  });
});
