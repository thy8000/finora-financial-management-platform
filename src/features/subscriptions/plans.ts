export type PlanTier = "FREE" | "PRO";

export type PlanLimits = {
  members: number | null;
  customers: number | null;
  transactionsPerMonth: number | null;
  advancedReports: boolean;
  pdfExport: boolean;
};

export const PLAN_LIMITS: Record<PlanTier, PlanLimits> = {
  FREE: {
    members: 1,
    customers: 20,
    transactionsPerMonth: 100,
    advancedReports: false,
    pdfExport: false,
  },
  PRO: {
    members: 5,
    customers: null,
    transactionsPerMonth: null,
    advancedReports: true,
    pdfExport: true,
  },
};

export const PLAN_LABELS: Record<PlanTier, string> = {
  FREE: "Free",
  PRO: "Pro",
};

export function getPlanLimits(plan: PlanTier): PlanLimits {
  return PLAN_LIMITS[plan];
}

export function formatLimit(value: number | null): string {
  return value === null ? "Ilimitado" : String(value);
}
