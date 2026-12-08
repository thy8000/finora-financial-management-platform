import { describe, expect, it } from "vitest";

import {
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from "@/features/auth/schemas";

const validRegistration = {
  name: "Maria Silva",
  email: "Maria@Empresa.com",
  password: "Senha1234",
  passwordConfirmation: "Senha1234",
};

describe("registerSchema", () => {
  it("normaliza o e-mail para minúsculas", () => {
    const result = registerSchema.parse(validRegistration);

    expect(result.email).toBe("maria@empresa.com");
  });

  it("rejeita senhas diferentes", () => {
    const result = registerSchema.safeParse({
      ...validRegistration,
      passwordConfirmation: "Outra1234",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.path).toContain("passwordConfirmation");
    }
  });

  it("rejeita senha sem número", () => {
    const result = registerSchema.safeParse({
      ...validRegistration,
      password: "SomenteLetras",
      passwordConfirmation: "SomenteLetras",
    });

    expect(result.success).toBe(false);
  });

  it("rejeita e-mail inválido", () => {
    const result = registerSchema.safeParse({
      ...validRegistration,
      email: "nao-e-email",
    });

    expect(result.success).toBe(false);
  });
});

describe("loginSchema", () => {
  it("aceita credenciais básicas", () => {
    const result = loginSchema.safeParse({
      email: "maria@empresa.com",
      password: "qualquer-senha",
    });

    expect(result.success).toBe(true);
  });

  it("rejeita senha vazia", () => {
    const result = loginSchema.safeParse({
      email: "maria@empresa.com",
      password: "",
    });

    expect(result.success).toBe(false);
  });
});

describe("resetPasswordSchema", () => {
  it("exige token e confirmação", () => {
    const result = resetPasswordSchema.safeParse({
      token: "token-curto",
      password: "Senha1234",
      passwordConfirmation: "Senha1234",
    });

    expect(result.success).toBe(false);
  });
});
