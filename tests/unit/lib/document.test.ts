import { describe, expect, it } from "vitest";

import {
  formatDocument,
  isValidCnpj,
  isValidCpf,
  isValidDocument,
  stripDocument,
} from "@/lib/document";

describe("documentos", () => {
  it("valida CPFs de teste conhecidos", () => {
    expect(isValidCpf("529.982.247-25")).toBe(true);
    expect(isValidCpf("111.444.777-35")).toBe(true);
  });

  it("rejeita CPF inválido e dígitos repetidos", () => {
    expect(isValidCpf("529.982.247-24")).toBe(false);
    expect(isValidCpf("111.111.111-11")).toBe(false);
    expect(isValidCpf("123")).toBe(false);
  });

  it("valida CNPJs de teste conhecidos", () => {
    expect(isValidCnpj("11.222.333/0001-81")).toBe(true);
    expect(isValidCnpj("45.723.174/0001-10")).toBe(true);
  });

  it("rejeita CNPJ inválido e dígitos repetidos", () => {
    expect(isValidCnpj("11.222.333/0001-80")).toBe(false);
    expect(isValidCnpj("00.000.000/0000-00")).toBe(false);
  });

  it("detecta o tipo pelo tamanho", () => {
    expect(isValidDocument("529.982.247-25")).toBe(true);
    expect(isValidDocument("11.222.333/0001-81")).toBe(true);
    expect(isValidDocument("123.456.789-00")).toBe(false);
  });

  it("remove máscara e formata", () => {
    expect(stripDocument("529.982.247-25")).toBe("52998224725");
    expect(formatDocument("52998224725")).toBe("529.982.247-25");
    expect(formatDocument("11222333000181")).toBe("11.222.333/0001-81");
  });
});
