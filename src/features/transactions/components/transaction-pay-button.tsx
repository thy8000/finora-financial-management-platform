"use client";

import { CheckCircle2 } from "lucide-react";
import { useActionState } from "react";

import { SubmitButton } from "@/components/shared/submit-button";
import { markTransactionPaidAction } from "@/features/transactions/actions";
import { initialActionState } from "@/types/actions";

export function TransactionPayButton({
  transactionId,
}: {
  transactionId: string;
}) {
  const [state, formAction] = useActionState(
    markTransactionPaidAction,
    initialActionState,
  );

  return (
    <form action={formAction} className="flex flex-col items-end gap-1">
      <input type="hidden" name="transactionId" value={transactionId} />
      <SubmitButton
        variant="outline"
        size="sm"
        className="gap-1.5"
        pendingLabel="Pagando..."
      >
        <CheckCircle2 className="size-3.5" aria-hidden="true" />
        Marcar como paga
      </SubmitButton>
      {state.status === "error" && state.message ? (
        <span className="max-w-56 text-right text-xs text-destructive">
          {state.message}
        </span>
      ) : null}
    </form>
  );
}
