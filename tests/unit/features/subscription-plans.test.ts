import { describe, expect, it } from "vitest";

import {
  PLAN_LIMITS,
  formatLimit,
  getPlanLimits,
} from "@/features/subscriptions/plans";
import {
  isProStatus,
  mapStripeStatus,
} from "@/features/subscriptions/stripe-status";

describe("planos e entitlements", () => {
  it("define limites de Free e Pro", () => {
    expect(PLAN_LIMITS.FREE).toMatchObject({
      members: 1,
      customers: 20,
      transactionsPerMonth: 100,
      advancedReports: false,
      pdfExport: false,
    });
    expect(PLAN_LIMITS.PRO).toMatchObject({
      members: 5,
      customers: null,
      transactionsPerMonth: null,
      advancedReports: true,
      pdfExport: true,
    });
  });

  it("retorna limites por plano", () => {
    expect(getPlanLimits("FREE").members).toBe(1);
    expect(getPlanLimits("PRO").members).toBe(5);
  });

  it("formata limites ilimitados", () => {
    expect(formatLimit(20)).toBe("20");
    expect(formatLimit(null)).toBe("Ilimitado");
  });

  it("mapeia status Stripe para o enum interno", () => {
    expect(mapStripeStatus("active")).toBe("ACTIVE");
    expect(mapStripeStatus("trialing")).toBe("TRIALING");
    expect(mapStripeStatus("past_due")).toBe("PAST_DUE");
    expect(mapStripeStatus("canceled")).toBe("CANCELED");
    expect(mapStripeStatus("desconhecido")).toBe("INCOMPLETE");
  });

  it("considera Pro apenas ativo ou em teste", () => {
    expect(isProStatus("ACTIVE")).toBe(true);
    expect(isProStatus("TRIALING")).toBe(true);
    expect(isProStatus("PAST_DUE")).toBe(false);
    expect(isProStatus("CANCELED")).toBe(false);
    expect(isProStatus(null)).toBe(false);
  });
});
