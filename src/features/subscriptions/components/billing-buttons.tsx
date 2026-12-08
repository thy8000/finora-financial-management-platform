"use client";

import { CreditCard, ExternalLink } from "lucide-react";
import { useActionState } from "react";

import { FormAlert } from "@/components/shared/form-alert";
import { SubmitButton } from "@/components/shared/submit-button";
import {
  createCheckoutSessionAction,
  createPortalSessionAction,
} from "@/features/subscriptions/actions";
import { initialActionState } from "@/types/actions";

export function CheckoutButton({ configured }: { configured: boolean }) {
  const [state, formAction] = useActionState(
    createCheckoutSessionAction,
    initialActionState,
  );

  if (!configured) {
    return (
      <p className="text-sm text-muted-foreground">
        Configure `STRIPE_SECRET_KEY`, `STRIPE_PRICE_PRO_MONTHLY` e o webhook
        para habilitar o checkout.
      </p>
    );
  }

  return (
    <form action={formAction} className="space-y-3">
      <FormAlert state={state} />
      <SubmitButton size="lg" className="h-10 gap-2" pendingLabel="Abrindo...">
        <CreditCard className="size-4" aria-hidden="true" />
        Assinar Pro
      </SubmitButton>
    </form>
  );
}

export function PortalButton({
  configured,
  hasCustomer,
}: {
  configured: boolean;
  hasCustomer: boolean;
}) {
  const [state, formAction] = useActionState(
    createPortalSessionAction,
    initialActionState,
  );

  if (!configured || !hasCustomer) {
    return (
      <p className="text-sm text-muted-foreground">
        {hasCustomer
          ? "Configure o Stripe para abrir o portal de cobrança."
          : "O portal fica disponível após a primeira assinatura via Stripe."}
      </p>
    );
  }

  return (
    <form action={formAction} className="space-y-3">
      <FormAlert state={state} />
      <SubmitButton
        variant="outline"
        size="lg"
        className="h-10 gap-2"
        pendingLabel="Abrindo..."
      >
        <ExternalLink className="size-4" aria-hidden="true" />
        Gerenciar assinatura
      </SubmitButton>
    </form>
  );
}
