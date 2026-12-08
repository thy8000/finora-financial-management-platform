import { describe, expect, it } from "vitest";

import {
  centsToDecimalString,
  moneyToString,
  parseAmountToCents,
} from "@/lib/money";

describe("parseAmountToCents", () => {
  it("aceita formato brasileiro", () => {
    expect(parseAmountToCents("1.234,56")).toBe(123456);
    expect(parseAmountToCents("R$ 1.234,56")).toBe(123456);
    expect(parseAmountToCents("1234,56")).toBe(123456);
  });

  it("aceita formato com ponto decimal", () => {
    expect(parseAmountToCents("1234.56")).toBe(123456);
    expect(parseAmountToCents("1234.5")).toBe(123450);
  });

  it("interpreta ponto como separador de milhar quando não há decimais", () => {
    expect(parseAmountToCents("1.234")).toBe(123400);
    expect(parseAmountToCents("1.234.567")).toBe(123456700);
  });

  it("rejeita zero, negativo e formatos inválidos", () => {
    expect(parseAmountToCents("0,00")).toBeNull();
    expect(parseAmountToCents("-10,00")).toBeNull();
    expect(parseAmountToCents("abc")).toBeNull();
    expect(parseAmountToCents("10,999")).toBeNull();
  });
});

describe("formatação decimal", () => {
  it("converte centavos para string decimal", () => {
    expect(centsToDecimalString(123456)).toBe("1234.56");
    expect(centsToDecimalString(1)).toBe("0.01");
  });

  it("normaliza valores monetários", () => {
    expect(moneyToString("1234.5")).toBe("1234.50");
  });
});
