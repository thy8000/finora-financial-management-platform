import { NextResponse } from "next/server";
import type Stripe from "stripe";

import { env } from "@/config/env";
import { syncSubscriptionFromStripe } from "@/features/subscriptions/stripe-sync";
import { getStripe } from "@/lib/stripe";
import { logger } from "@/lib/logger";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const PROVIDER = "stripe";

async function handleStripeEvent(event: Stripe.Event) {
  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;
      const organizationId =
        session.metadata?.organizationId ??
        session.client_reference_id ??
        undefined;

      const subscription =
        typeof session.subscription === "string"
          ? await getStripe().subscriptions.retrieve(session.subscription)
          : session.subscription;

      if (subscription) {
        await syncSubscriptionFromStripe(subscription, organizationId);
      }

      break;
    }

    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted": {
      const subscription = event.data.object as Stripe.Subscription;
      await syncSubscriptionFromStripe(subscription);
      break;
    }

    default:
      break;
  }
}

export async function POST(request: Request) {
  if (!env.STRIPE_SECRET_KEY || !env.STRIPE_WEBHOOK_SECRET) {
    return NextResponse.json(
      { error: "Stripe webhook não configurado." },
      { status: 503 },
    );
  }

  const signature = request.headers.get("stripe-signature");

  if (!signature) {
    return NextResponse.json({ error: "Assinatura ausente." }, { status: 400 });
  }

  const body = await request.text();
  let event: Stripe.Event;

  try {
    event = getStripe().webhooks.constructEvent(
      body,
      signature,
      env.STRIPE_WEBHOOK_SECRET,
    );
  } catch {
    return NextResponse.json(
      { error: "Assinatura inválida." },
      { status: 400 },
    );
  }

  const existing = await prisma.processedWebhookEvent.findUnique({
    where: {
      provider_externalEventId: {
        provider: PROVIDER,
        externalEventId: event.id,
      },
    },
  });

  if (existing?.status === "PROCESSED") {
    return NextResponse.json({ received: true, duplicate: true });
  }

  if (existing) {
    await prisma.processedWebhookEvent.update({
      where: { id: existing.id },
      data: { status: "PROCESSING", errorMessage: null },
    });
  } else {
    await prisma.processedWebhookEvent.create({
      data: {
        provider: PROVIDER,
        externalEventId: event.id,
        eventType: event.type,
        status: "PROCESSING",
      },
    });
  }

  try {
    await handleStripeEvent(event);

    await prisma.processedWebhookEvent.update({
      where: {
        provider_externalEventId: {
          provider: PROVIDER,
          externalEventId: event.id,
        },
      },
      data: { status: "PROCESSED", processedAt: new Date() },
    });

    logger.info("stripe.webhook.processed", {
      eventId: event.id,
      eventType: event.type,
    });

    return NextResponse.json({ received: true });
  } catch (error) {
    await prisma.processedWebhookEvent.update({
      where: {
        provider_externalEventId: {
          provider: PROVIDER,
          externalEventId: event.id,
        },
      },
      data: {
        status: "FAILED",
        errorMessage:
          error instanceof Error
            ? error.message.slice(0, 500)
            : "Erro desconhecido",
      },
    });

    logger.error("stripe.webhook.failed", {
      eventId: event.id,
      eventType: event.type,
      error,
    });

    return NextResponse.json(
      { error: "Falha ao processar evento." },
      { status: 500 },
    );
  }
}
