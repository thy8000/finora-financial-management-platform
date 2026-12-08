import type Stripe from "stripe";

import {
  mapStripeStatus,
  isProStatus,
} from "@/features/subscriptions/stripe-status";
import { prisma } from "@/lib/prisma";

function customerIdFromSubscription(subscription: Stripe.Subscription): string {
  return typeof subscription.customer === "string"
    ? subscription.customer
    : subscription.customer.id;
}

function periodFromSubscription(subscription: Stripe.Subscription) {
  const raw = subscription as unknown as {
    current_period_start?: number;
    current_period_end?: number;
  };
  const item = subscription.items.data[0] as unknown as
    { current_period_start?: number; current_period_end?: number } | undefined;
  const start = raw.current_period_start ?? item?.current_period_start;
  const end = raw.current_period_end ?? item?.current_period_end;

  return {
    currentPeriodStart: start ? new Date(start * 1000) : null,
    currentPeriodEnd: end ? new Date(end * 1000) : null,
  };
}

export async function syncSubscriptionFromStripe(
  subscription: Stripe.Subscription,
  organizationIdHint?: string,
) {
  const customerId = customerIdFromSubscription(subscription);
  const metadataOrganizationId = subscription.metadata.organizationId;
  let organizationId: string | undefined =
    organizationIdHint ?? metadataOrganizationId;

  if (!organizationId) {
    const existing = await prisma.subscription.findFirst({
      where: {
        OR: [
          { stripeSubscriptionId: subscription.id },
          { stripeCustomerId: customerId },
        ],
      },
      select: { organizationId: true },
    });

    organizationId = existing?.organizationId;
  }

  if (!organizationId) {
    throw new Error(
      `Organização não encontrada para a assinatura ${subscription.id}.`,
    );
  }

  const status = mapStripeStatus(subscription.status);
  const plan = isProStatus(status) ? "PRO" : "FREE";
  const priceId = subscription.items.data[0]?.price.id ?? null;
  const { currentPeriodStart, currentPeriodEnd } =
    periodFromSubscription(subscription);

  const data = {
    plan,
    status,
    stripeCustomerId: customerId,
    stripeSubscriptionId: subscription.id,
    stripePriceId: priceId,
    currentPeriodStart,
    currentPeriodEnd,
    cancelAtPeriodEnd: subscription.cancel_at_period_end,
  } as const;

  const saved = await prisma.subscription.upsert({
    where: { organizationId },
    update: data,
    create: {
      organizationId,
      ...data,
    },
  });

  await prisma.auditLog.create({
    data: {
      organizationId,
      userId: null,
      action: "subscription.sync",
      entity: "Subscription",
      entityId: saved.id,
      metadata: {
        status,
        plan,
        stripeSubscriptionId: subscription.id,
      },
    },
  });

  return saved;
}
