import type { SubscriptionStatus } from "@/generated/prisma/enums";

export const STRIPE_STATUS_MAP: Record<string, SubscriptionStatus> = {
  active: "ACTIVE",
  trialing: "TRIALING",
  past_due: "PAST_DUE",
  canceled: "CANCELED",
  incomplete: "INCOMPLETE",
  incomplete_expired: "INCOMPLETE_EXPIRED",
  unpaid: "UNPAID",
  paused: "PAUSED",
};

export function mapStripeStatus(status: string): SubscriptionStatus {
  return STRIPE_STATUS_MAP[status] ?? "INCOMPLETE";
}

export function isProStatus(status: SubscriptionStatus | null): boolean {
  return status === "ACTIVE" || status === "TRIALING";
}
