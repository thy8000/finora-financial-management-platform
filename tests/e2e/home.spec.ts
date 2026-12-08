import { expect, test } from "@playwright/test";

test("landing page apresenta a proposta do Finora", async ({ page }) => {
  await page.goto("/");

  await expect(page).toHaveTitle(/Finora/);
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: /clareza financeira/i,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /criar conta grátis/i }),
  ).toBeVisible();
});

test("página de login mostra o formulário de credenciais", async ({ page }) => {
  await page.goto("/login");

  await expect(
    page.getByRole("heading", { level: 1, name: /entrar no finora/i }),
  ).toBeVisible();
  await expect(page.getByLabel("E-mail")).toBeVisible();
  await expect(page.getByLabel("Senha", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Entrar" })).toBeVisible();
});
