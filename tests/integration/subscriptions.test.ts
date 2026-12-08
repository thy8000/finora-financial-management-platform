import { randomUUID } from "node:crypto";

import type Stripe from "stripe";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import {
  assertCanAddCustomer,
  assertCanAddMember,
  assertCanCreateTransaction,
  getBillingOverview,
  getOrganizationPlan,
  getPlanUsage,
} from "@/features/subscriptions/services";
import { syncSubscriptionFromStripe } from "@/features/subscriptions/stripe-sync";
import { parseCivilDateInput, todayCivilDate } from "@/lib/date";
import { DomainError } from "@/server/errors";

import {
  cleanupOrganizations,
  createOrganizationForUser,
  createUser,
  isDatabaseAvailable,
  prisma,
} from "./helpers/db";

const databaseAvailable = await isDatabaseAvailable();

describe.skipIf(!databaseAvailable)("planos e limites", () => {
  const suffix = randomUUID().slice(0, 8);
  let userId = "";
  let organizationId = "";
  let accountId = "";

  beforeAll(async () => {
    if (!prisma) {
      return;
    }

    const user = await createUser({
      email: `plans-${suffix}@finora.test`,
    });
    userId = user.id;

    const organization = await createOrganizationForUser({
      userId,
      name: `Plans ${suffix}`,
    });
    organizationId = organization.id;

    const account = await prisma.financialAccount.create({
      data: {
        organizationId,
        name: "Conta Planos",
        type: "CHECKING",
        initialBalance: "0.00",
      },
    });
    accountId = account.id;
  });

  afterAll(async () => {
    await cleanupOrganizations([organizationId], [userId]);
    await prisma?.$disconnect();
  });

  it("começa no Free e bloqueia limites de membros, clientes e transações", async () => {
    const plan = await getOrganizationPlan(organizationId);
    const usage = await getPlanUsage(organizationId);

    expect(plan.plan).toBe("FREE");
    expect(usage).toEqual({ members: 1, customers: 0, transactions: 0 });

    await expect(assertCanAddMember(organizationId)).rejects.toMatchObject<
      Partial<DomainError>
    >({ code: "PLAN_LIMIT_REACHED" });

    await assertCanAddCustomer(organizationId);
    await assertCanCreateTransaction(organizationId);

    await prisma?.customer.createMany({
      data: Array.from({ length: 20 }, (_, index) => ({
        organizationId,
        name: `Cliente Limite ${index}`,
      })),
    });

    await expect(assertCanAddCustomer(organizationId)).rejects.toMatchObject<
      Partial<DomainError>
    >({ code: "PLAN_LIMIT_REACHED" });

    const transactionDate = parseCivilDateInput(todayCivilDate());

    await prisma?.transaction.createMany({
      data: Array.from({ length: 100 }, (_, index) => ({
        organizationId,
        financialAccountId: accountId,
        description: `Limite ${index}`,
        amount: "1.00",
        type: "EXPENSE" as const,
        status: "PENDING" as const,
        transactionDate,
        createdById: userId,
      })),
    });

    await expect(
      assertCanCreateTransaction(organizationId),
    ).rejects.toMatchObject<Partial<DomainError>>({
      code: "PLAN_LIMIT_REACHED",
    });
  });

  it("libera limites ao ativar o Pro", async () => {
    await prisma?.subscription.upsert({
      where: { organizationId },
      update: { plan: "PRO", status: "ACTIVE" },
      create: { organizationId, plan: "PRO", status: "ACTIVE" },
    });

    const plan = await getOrganizationPlan(organizationId);
    const overview = await getBillingOverview(organizationId);

    expect(plan.plan).toBe("PRO");
    expect(overview.plan).toBe("PRO");
    expect(overview.usage.customers).toBe(20);
    expect(overview.usage.transactions).toBe(100);

    await assertCanAddMember(organizationId);
    await assertCanAddCustomer(organizationId);
    await assertCanCreateTransaction(organizationId);
  });

  it("sincroniza status e plano a partir de uma assinatura Stripe", async () => {
    const subscription = {
      id: `sub_test_${suffix}`,
      customer: `cus_test_${suffix}`,
      status: "active",
      metadata: { organizationId },
      items: {
        data: [
          {
            price: { id: "price_test_pro" },
            current_period_start: 1767225600,
            current_period_end: 1769904000,
          },
        ],
      },
      cancel_at_period_end: false,
    } as unknown as Stripe.Subscription;

    const synced = await syncSubscriptionFromStripe(subscription);

    expect(synced.plan).toBe("PRO");
    expect(synced.status).toBe("ACTIVE");
    expect(synced.stripeSubscriptionId).toBe(subscription.id);
    expect(synced.stripePriceId).toBe("price_test_pro");
    expect(synced.currentPeriodStart).toBeInstanceOf(Date);
    expect(synced.currentPeriodEnd).toBeInstanceOf(Date);

    const canceled = {
      ...subscription,
      status: "canceled",
      cancel_at_period_end: true,
    } as unknown as Stripe.Subscription;

    const syncedCanceled = await syncSubscriptionFromStripe(canceled);

    expect(syncedCanceled.plan).toBe("FREE");
    expect(syncedCanceled.status).toBe("CANCELED");
    expect(syncedCanceled.cancelAtPeriodEnd).toBe(true);
  });
});
