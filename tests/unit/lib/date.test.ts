import { describe, expect, it } from "vitest";

import {
  addDaysToCivilDate,
  formatCivilDate,
  isInvoiceOverdue,
  isOverdue,
  parseCivilDateInput,
  parseCivilDateInstant,
  toCivilDateInputValue,
  todayCivilDate,
} from "@/lib/date";

describe("datas civis", () => {
  it("converte input YYYY-MM-DD sem deslocar o dia", () => {
    const date = parseCivilDateInput("2026-12-04");

    expect(toCivilDateInputValue(date)).toBe("2026-12-04");
    expect(formatCivilDate(date)).toBe("04/12/2026");
  });

  it("cria instante ao meio-dia UTC para paidAt", () => {
    const instant = parseCivilDateInstant("2026-12-04");

    expect(instant.toISOString()).toBe("2026-12-04T12:00:00.000Z");
  });

  it("formata Date de coluna date do Prisma", () => {
    expect(formatCivilDate(new Date("2026-12-04T00:00:00.000Z"))).toBe(
      "04/12/2026",
    );
  });

  it("retorna uma data civil de São Paulo", () => {
    expect(todayCivilDate()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("detecta vencimento apenas para PENDING", () => {
    const dueDate = new Date("2026-12-01T00:00:00.000Z");

    expect(isOverdue("PENDING", dueDate, "2026-12-04")).toBe(true);
    expect(isOverdue("PAID", dueDate, "2026-12-04")).toBe(false);
    expect(isOverdue("CANCELLED", dueDate, "2026-12-04")).toBe(false);
    expect(isOverdue("PENDING", null, "2026-12-04")).toBe(false);
    expect(isOverdue("PENDING", dueDate, "2026-11-30")).toBe(false);
  });

  it("detecta cobrança atrasada pendente ou parcial", () => {
    const dueDate = new Date("2026-12-01T00:00:00.000Z");

    expect(isInvoiceOverdue("PENDING", dueDate, "2026-12-04")).toBe(true);
    expect(isInvoiceOverdue("PARTIALLY_PAID", dueDate, "2026-12-04")).toBe(
      true,
    );
    expect(isInvoiceOverdue("PAID", dueDate, "2026-12-04")).toBe(false);
    expect(isInvoiceOverdue("CANCELLED", dueDate, "2026-12-04")).toBe(false);
  });

  it("adiciona dias em data civil", () => {
    expect(addDaysToCivilDate("2026-12-01", 30)).toBe("2026-12-31");
    expect(addDaysToCivilDate("2026-12-31", 1)).toBe("2027-01-01");
  });
});
