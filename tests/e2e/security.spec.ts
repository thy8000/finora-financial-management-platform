import { expect, test } from "@playwright/test";

test.describe("segurança de rotas e headers", () => {
  test("rotas privadas redirecionam usuário sem sessão", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login/);

    await page.goto("/accounts");
    await expect(page).toHaveURL(/\/login/);

    await page.goto("/settings/billing");
    await expect(page).toHaveURL(/\/login/);
  });

  test("exportação CSV exige autenticação", async ({ request }) => {
    const response = await request.get(
      "/api/reports/export?from=2026-01-01&to=2026-12-31",
    );

    expect(response.status()).toBe(401);
  });

  test("aplicação envia headers de segurança", async ({ request }) => {
    const response = await request.get("/");
    const headers = response.headers();

    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["content-security-policy"]).toContain("default-src 'self'");
    expect(headers["cross-origin-opener-policy"]).toBe("same-origin");
  });

  test("página inexistente mostra 404 amigável", async ({ page }) => {
    await page.goto("/pagina-que-nao-existe");

    await expect(
      page.getByRole("heading", { name: "Página não encontrada" }),
    ).toBeVisible();
  });
});
