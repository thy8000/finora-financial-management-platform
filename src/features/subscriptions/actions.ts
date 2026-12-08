"use server";

import { redirect } from "next/navigation";

import { env } from "@/config/env";
import { getProPriceId, getStripe, isStripeConfigured } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";
import { requireActiveOrganization } from "@/server/organizations/active";
import { can } from "@/server/permissions";
import type { ActionState } from "@/types/actions";

async function ensureBillingPermission() {
  const context = await requireActiveOrganization();

  if (!can(context.membership.role, "billing:manage")) {
    return {
      context: null,
      error: {
        status: "error",
        message: "Apenas o proprietário pode gerenciar a assinatura.",
      } satisfies ActionState,
    };
  }

  return { context, error: null };
}

export async function createCheckoutSessionAction(
  _previousState: ActionState,
): Promise<ActionState> {
  const permission = await ensureBillingPermission();

  if (!permission.context) {
    return permission.error ?? { status: "error", message: "Sem permissão." };
  }

  if (!isStripeConfigured()) {
    return {
      status: "error",
      message:
        "Stripe não configurado. Defina STRIPE_SECRET_KEY e STRIPE_PRICE_PRO_MONTHLY.",
    };
  }

  const context = permission.context;
  let checkoutUrl: string | null = null;

  try {
    const stripe = getStripe();
    const priceId = getProPriceId();
    const subscription = await prisma.subscription.findUnique({
      where: { organizationId: context.organization.id },
      select: { stripeCustomerId: true },
    });

    let customerId = subscription?.stripeCustomerId ?? null;

    if (!customerId) {
      const customer = await stripe.customers.create({
        email: context.user.email ?? undefined,
        name: context.organization.name,
        metadata: { organizationId: context.organization.id },
      });

      customerId = customer.id;

      await prisma.subscription.upsert({
        where: { organizationId: context.organization.id },
        update: { stripeCustomerId: customerId },
        create: {
          organizationId: context.organization.id,
          plan: "FREE",
          status: "INCOMPLETE",
          stripeCustomerId: customerId,
        },
      });
    }

    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      customer: customerId,
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${env.NEXT_PUBLIC_APP_URL}/settings/billing?checkout=success`,
      cancel_url: `${env.NEXT_PUBLIC_APP_URL}/settings/billing?checkout=cancel`,
      client_reference_id: context.organization.id,
      metadata: { organizationId: context.organization.id },
      subscription_data: {
        metadata: { organizationId: context.organization.id },
      },
      allow_promotion_codes: true,
    });

    checkoutUrl = session.url;
  } catch (error) {
    console.error(
      "[stripe] Falha ao criar checkout:",
      error instanceof Error ? error.name : "erro desconhecido",
    );
    return {
      status: "error",
      message: "Não foi possível iniciar o checkout. Tente novamente.",
    };
  }

  if (!checkoutUrl) {
    return { status: "error", message: "Checkout sem URL de retorno." };
  }

  redirect(checkoutUrl);
}

export async function createPortalSessionAction(
  _previousState: ActionState,
): Promise<ActionState> {
  const permission = await ensureBillingPermission();

  if (!permission.context) {
    return permission.error ?? { status: "error", message: "Sem permissão." };
  }

  if (!isStripeConfigured()) {
    return {
      status: "error",
      message: "Stripe não configurado para abrir o portal de cobrança.",
    };
  }

  const context = permission.context;
  const subscription = await prisma.subscription.findUnique({
    where: { organizationId: context.organization.id },
    select: { stripeCustomerId: true },
  });

  if (!subscription?.stripeCustomerId) {
    return {
      status: "error",
      message: "Esta organização ainda não possui cliente Stripe.",
    };
  }

  let portalUrl: string | null = null;

  try {
    const stripe = getStripe();
    const session = await stripe.billingPortal.sessions.create({
      customer: subscription.stripeCustomerId,
      return_url: `${env.NEXT_PUBLIC_APP_URL}/settings/billing`,
    });
    portalUrl = session.url;
  } catch (error) {
    console.error(
      "[stripe] Falha ao criar portal:",
      error instanceof Error ? error.name : "erro desconhecido",
    );
    return {
      status: "error",
      message: "Não foi possível abrir o portal de cobrança.",
    };
  }

  if (!portalUrl) {
    return { status: "error", message: "Portal sem URL de retorno." };
  }

  redirect(portalUrl);
}
