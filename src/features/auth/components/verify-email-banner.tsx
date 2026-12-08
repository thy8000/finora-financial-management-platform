"use client";

import { useActionState } from "react";

import { SubmitButton } from "@/components/shared/submit-button";
import { resendVerificationAction } from "@/features/auth/actions";
import { initialActionState } from "@/types/actions";

export function VerifyEmailBanner({ email }: { email: string }) {
  const [state, formAction] = useActionState(
    resendVerificationAction,
    initialActionState,
  );

  return (
    <div className="rounded-xl border border-amber-300/60 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-400/30 dark:bg-amber-950/30 dark:text-amber-200">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-medium">Confirme seu e-mail</p>
          <p className="mt-0.5 text-amber-900/80 dark:text-amber-200/80">
            Enviamos um link para {email}. Verifique também a caixa de spam.
          </p>
          {state.message ? <p className="mt-1">{state.message}</p> : null}
        </div>
        <form action={formAction}>
          <SubmitButton
            variant="outline"
            size="sm"
            className="h-8 shrink-0 border-amber-400/60 bg-transparent text-amber-900 hover:bg-amber-100 dark:text-amber-200 dark:hover:bg-amber-900/40"
            pendingLabel="Enviando..."
          >
            Reenviar link
          </SubmitButton>
        </form>
      </div>
    </div>
  );
}
