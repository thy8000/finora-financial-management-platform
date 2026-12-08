import { describe, expect, it } from "vitest";

import { resolvePeriod } from "@/features/dashboard/period";

describe("resolvePeriod", () => {
  const today = "2026-12-08";

  it("usa 30 dias por padrão", () => {
    const period = resolvePeriod({}, today);

    expect(period.range).toBe("30");
    expect(period.from).toBe("2026-11-09");
    expect(period.to).toBe(today);
    expect(period.label).toBe("Últimos 30 dias");
  });

  it("resolve períodos de 7, 90 e 180 dias", () => {
    expect(resolvePeriod({ range: "7" }, today).from).toBe("2026-12-02");
    expect(resolvePeriod({ range: "90" }, today).from).toBe("2026-09-10");
    expect(resolvePeriod({ range: "180" }, today).from).toBe("2026-06-12");
  });

  it("aceita intervalo personalizado válido", () => {
    const period = resolvePeriod(
      { range: "custom", from: "2026-11-01", to: "2026-11-30" },
      today,
    );

    expect(period.range).toBe("custom");
    expect(period.from).toBe("2026-11-01");
    expect(period.to).toBe("2026-11-30");
    expect(period.label).toContain("01/11/2026");
    expect(period.label).toContain("30/11/2026");
  });

  it("faz fallback para 30 dias em intervalo inválido", () => {
    const period = resolvePeriod(
      { range: "custom", from: "2026-12-31", to: "2026-12-01" },
      today,
    );

    expect(period.range).toBe("30");
    expect(period.from).toBe("2026-11-09");
  });
});
