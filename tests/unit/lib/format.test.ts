import { describe, expect, it } from "vitest";

import {
  formatCompactNumber,
  formatCurrency,
  formatDate,
  formatDateTime,
  formatLongDate,
  parseCivilDate,
} from "@/lib/format";

describe("formatCurrency", () => {
  it("formata valores em BRL", () => {
    const formatted = formatCurrency(1234.56);

    expect(formatted).toContain("R$");
    expect(formatted).toContain("1.234,56");
  });

  it("aceita strings decimais vindas do Prisma", () => {
    const formatted = formatCurrency("9876.5");

    expect(formatted).toContain("9.876,50");
  });

  it("retorna travessão para valores inválidos", () => {
    expect(formatCurrency("não é número")).toBe("—");
    expect(formatCurrency(Number.NaN)).toBe("—");
  });
});

describe("parseCivilDate", () => {
  it("mantém datas civis no mesmo dia, sem deslocamento de fuso", () => {
    const date = parseCivilDate("2026-12-04");

    expect(date.getFullYear()).toBe(2026);
    expect(date.getMonth()).toBe(11);
    expect(date.getDate()).toBe(4);
  });

  it("preserva instantes completos", () => {
    const date = parseCivilDate("2026-12-04T18:30:00.000Z");

    expect(date.toISOString()).toBe("2026-12-04T18:30:00.000Z");
  });
});

describe("date formatting", () => {
  it("formata data curta em pt-BR", () => {
    expect(formatDate("2026-12-04")).toBe("04/12/2026");
  });

  it("formata data longa em pt-BR", () => {
    expect(formatLongDate("2026-12-04")).toContain("dezembro");
  });

  it("retorna travessão para datas inválidas", () => {
    expect(formatDate("data-invalida")).toBe("—");
  });
});

describe("formatDateTime", () => {
  it("formata data e hora em pt-BR", () => {
    const formatted = formatDateTime("2026-12-04T18:30:00.000Z");

    expect(formatted).toContain("04/12/2026");
    expect(formatted).toContain("15:30");
  });

  it("retorna travessão para data inválida", () => {
    expect(formatDateTime("data-invalida")).toBe("—");
  });
});

describe("formatCompactNumber", () => {
  it("compacta números grandes", () => {
    expect(formatCompactNumber(12_500)).toMatch(/12,5\s*mil/i);
  });
});
