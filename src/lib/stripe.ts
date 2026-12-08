import "server-only";

import Stripe from "stripe";

import { env } from "@/config/env";

let stripeClient: Stripe | null = null;

export function isStripeConfigured(): boolean {
  return Boolean(env.STRIPE_SECRET_KEY && env.STRIPE_PRICE_PRO_MONTHLY);
}

export function getStripe(): Stripe {
  if (!env.STRIPE_SECRET_KEY) {
    throw new Error("STRIPE_SECRET_KEY não configurada.");
  }

  stripeClient ??= new Stripe(env.STRIPE_SECRET_KEY);

  return stripeClient;
}

export function getProPriceId(): string {
  if (!env.STRIPE_PRICE_PRO_MONTHLY) {
    throw new Error("STRIPE_PRICE_PRO_MONTHLY não configurado.");
  }

  return env.STRIPE_PRICE_PRO_MONTHLY;
}
