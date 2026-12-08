import type { PlanTier } from "@/features/subscriptions/plans";
import { getPlanLimits } from "@/features/subscriptions/plans";
import { isProStatus } from "@/features/subscriptions/stripe-status";
import { parseCivilDateInput, todayCivilDate } from "@/lib/date";
import { prisma } from "@/lib/prisma";
import { DomainError } from "@/server/errors";

export {
  isProStatus,
  mapStripeStatus,
} from "@/features/subscriptions/stripe-status";

export async function getOrganizationPlan(organizationId: string) {
  const subscription = await prisma.subscription.findUnique({
    where: { organizationId },
    select: { plan: true, status: true },
  });
  const isPro =
    subscription?.plan === "PRO" && isProStatus(subscription.status);
  const plan: PlanTier = isPro ? "PRO" : "FREE";

  return {
    plan,
    status: subscription?.status ?? null,
    limits: getPlanLimits(plan),
  };
}

export async function getPlanUsage(organizationId: string) {
  const today = todayCivilDate();
  const monthStart = `${today.slice(0, 7)}-01`;
  const fromDate = parseCivilDateInput(monthStart);
  const nextMonth = new Date(fromDate);
  nextMonth.setUTCMonth(nextMonth.getUTCMonth() + 1);

  const [members, customers, transactions] = await Promise.all([
    prisma.membership.count({ where: { organizationId } }),
    prisma.customer.count({
      where: { organizationId, archivedAt: null },
    }),
    prisma.transaction.count({
      where: {
        organizationId,
        status: { not: "CANCELLED" },
        transactionDate: { gte: fromDate, lt: nextMonth },
      },
    }),
  ]);

  return { members, customers, transactions };
}

export async function getBillingOverview(organizationId: string) {
  const [subscription, planInfo, usage] = await Promise.all([
    prisma.subscription.findUnique({ where: { organizationId } }),
    getOrganizationPlan(organizationId),
    getPlanUsage(organizationId),
  ]);

  return { subscription, ...planInfo, usage };
}

function limitError(label: string, limit: number): DomainError {
  return new DomainError(
    `Limite de ${label} do seu plano atingido (${limit}). Faça upgrade para o Pro.`,
    "PLAN_LIMIT_REACHED",
  );
}

export async function assertCanAddMember(organizationId: string) {
  const { limits } = await getOrganizationPlan(organizationId);
  const usage = await getPlanUsage(organizationId);

  if (limits.members !== null && usage.members >= limits.members) {
    throw limitError("membros", limits.members);
  }
}

export async function assertCanAddCustomer(organizationId: string) {
  const { limits } = await getOrganizationPlan(organizationId);
  const usage = await getPlanUsage(organizationId);

  if (limits.customers !== null && usage.customers >= limits.customers) {
    throw limitError("clientes", limits.customers);
  }
}

export async function assertCanCreateTransaction(organizationId: string) {
  const { limits } = await getOrganizationPlan(organizationId);
  const usage = await getPlanUsage(organizationId);

  if (
    limits.transactionsPerMonth !== null &&
    usage.transactions >= limits.transactionsPerMonth
  ) {
    throw limitError("transações", limits.transactionsPerMonth);
  }
}
