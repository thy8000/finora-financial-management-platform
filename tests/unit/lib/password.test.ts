import { describe, expect, it } from "vitest";

import { BCRYPT_COST, hashPassword, verifyPassword } from "@/lib/password";

describe("password", () => {
  it("gera um hash bcrypt com o custo configurado", async () => {
    const hash = await hashPassword("SenhaSegura123");

    expect(hash.startsWith(`$2b$${BCRYPT_COST}$`)).toBe(true);
    expect(hash).not.toContain("SenhaSegura123");
  });

  it("valida a senha correta", async () => {
    const hash = await hashPassword("SenhaSegura123");

    await expect(verifyPassword("SenhaSegura123", hash)).resolves.toBe(true);
  });

  it("rejeita a senha incorreta", async () => {
    const hash = await hashPassword("SenhaSegura123");

    await expect(verifyPassword("OutraSenha123", hash)).resolves.toBe(false);
  });

  it("gera salts diferentes para a mesma senha", async () => {
    const [first, second] = await Promise.all([
      hashPassword("SenhaSegura123"),
      hashPassword("SenhaSegura123"),
    ]);

    expect(first).not.toBe(second);
  });

  it("retorna false para hash inválido", async () => {
    await expect(
      verifyPassword("SenhaSegura123", "hash-invalido"),
    ).resolves.toBe(false);
  });
});
