import { describe, expect, it } from "vitest";

import {
  archiveOrganizationSchema,
  createOrganizationSchema,
  inviteMemberSchema,
  updateOrganizationSchema,
} from "@/features/organizations/schemas";

describe("schemas de organização", () => {
  it("aceita nome válido", () => {
    expect(
      createOrganizationSchema.safeParse({ name: "Minha Empresa" }).success,
    ).toBe(true);
  });

  it("rejeita nome curto", () => {
    expect(createOrganizationSchema.safeParse({ name: "A" }).success).toBe(
      false,
    );
  });

  it("aceita CNPJ válido e rejeita inválido", () => {
    const base = {
      name: "Minha Empresa",
      email: "contato@empresa.com",
      phone: "",
    };

    expect(
      updateOrganizationSchema.safeParse({
        ...base,
        document: "11.222.333/0001-81",
      }).success,
    ).toBe(true);

    expect(
      updateOrganizationSchema.safeParse({
        ...base,
        document: "11.222.333/0001-80",
      }).success,
    ).toBe(false);
  });

  it("aceita CPF válido", () => {
    expect(
      updateOrganizationSchema.safeParse({
        name: "Pessoa Física",
        document: "529.982.247-25",
        email: "",
        phone: "",
      }).success,
    ).toBe(true);
  });

  it("restringe papéis de convite a ADMIN ou MEMBER", () => {
    expect(
      inviteMemberSchema.safeParse({
        email: "pessoa@empresa.com",
        role: "ADMIN",
      }).success,
    ).toBe(true);
    expect(
      inviteMemberSchema.safeParse({
        email: "pessoa@empresa.com",
        role: "OWNER",
      }).success,
    ).toBe(false);
  });

  it("exige confirmação no arquivamento", () => {
    expect(
      archiveOrganizationSchema.safeParse({ confirmName: "" }).success,
    ).toBe(false);
    expect(
      archiveOrganizationSchema.safeParse({ confirmName: "Minha Empresa" })
        .success,
    ).toBe(true);
  });
});
