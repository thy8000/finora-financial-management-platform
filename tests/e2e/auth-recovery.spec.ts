import { randomBytes } from "node:crypto";

import { expect, test } from "@playwright/test";

import { login } from "./helpers/auth";
import {
  cleanupOrganizations,
  createAuthToken,
  createUserWithOrganization,
  deleteUserById,
  isDatabaseAvailable,
  prisma,
} from "./helpers/db";

test.describe("verificação de e-mail e reset de senha", () => {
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

  test("verifica o e-mail e remove o banner de aviso", async ({ page }) => {
    const suffix = Date.now();
    const email = `verify-${suffix}@finora.test`;
    const password = "Senha1234";
    const { user, organization } = await createUserWithOrganization({
      email,
      name: "Usuário Verificação",
      password,
      organizationName: `Org Verificação ${suffix}`,
      emailVerified: false,
    });
    const token = randomBytes(32).toString("base64url");

    await createAuthToken({
      userId: user.id,
      type: "EMAIL_VERIFICATION",
      token,
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    });

    try {
      await page.goto(`/api/auth/verify-email?token=${token}`);

      await expect(page).toHaveURL(/\/login\?verified=1/);
      await expect(
        page.getByText("E-mail verificado com sucesso", { exact: false }),
      ).toBeVisible();

      await login(page, email, password);

      await expect(
        page.getByText("Confirme seu e-mail", { exact: false }),
      ).toHaveCount(0);
    } finally {
      await cleanupOrganizations([organization.id], [user.id]);
    }
  });

  test("redefine a senha com token de uso único", async ({ page }) => {
    const suffix = Date.now();
    const email = `reset-${suffix}@finora.test`;
    const oldPassword = "Senha1234";
    const newPassword = "NovaSenha123";
    const { user, organization } = await createUserWithOrganization({
      email,
      name: "Usuário Reset",
      password: oldPassword,
      organizationName: `Org Reset ${suffix}`,
    });
    const token = randomBytes(32).toString("base64url");

    await createAuthToken({
      userId: user.id,
      type: "PASSWORD_RESET",
      token,
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    });

    try {
      await page.goto(`/reset-password?token=${token}`);
      await page.getByLabel("Nova senha", { exact: true }).fill(newPassword);
      await page.getByLabel("Confirmar nova senha").fill(newPassword);
      await page.getByRole("button", { name: "Redefinir senha" }).click();

      await expect(page).toHaveURL(/\/login\?reset=1/);

      await login(page, email, newPassword);
      await expect(page).toHaveURL(/\/dashboard$/);
    } finally {
      await cleanupOrganizations([organization.id], [user.id]);
    }
  });

  test("não permite reutilizar o token de verificação", async ({ page }) => {
    const suffix = Date.now();
    const email = `reuse-${suffix}@finora.test`;
    const { user, organization } = await createUserWithOrganization({
      email,
      name: "Usuário Token Reuso",
      organizationName: `Org Reuso ${suffix}`,
      emailVerified: false,
    });
    const token = randomBytes(32).toString("base64url");

    await createAuthToken({
      userId: user.id,
      type: "EMAIL_VERIFICATION",
      token,
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    });

    try {
      await page.goto(`/api/auth/verify-email?token=${token}`);
      await expect(page).toHaveURL(/\/login\?verified=1/);

      await page.goto(`/api/auth/verify-email?token=${token}`);
      await expect(page).toHaveURL(/\/login\?verified=0/);
    } finally {
      await deleteUserById(user.id);
      await cleanupOrganizations([organization.id]);
    }
  });
});
