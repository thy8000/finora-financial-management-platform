"use client";

import { XCircle } from "lucide-react";
import { useActionState } from "react";

import { SubmitButton } from "@/components/shared/submit-button";
import { Input } from "@/components/ui/input";
import { cancelTransactionAction } from "@/features/transactions/actions";
import { initialActionState } from "@/types/actions";

export function TransactionCancelButton({
  transactionId,
  withReason = false,
}: {
  transactionId: string;
  withReason?: boolean;
}) {
  const [state, formAction] = useActionState(
    cancelTransactionAction,
    initialActionState,
  );

  return (
    <form
      action={formAction}
      onSubmit={(event) => {
        if (
          !window.confirm(
            "Cancelar esta transação? O histórico será preservado e o valor deixará de contar no saldo.",
          )
        ) {
          event.preventDefault();
        }
      }}
      className="flex flex-col items-end gap-2"
    >
      <input type="hidden" name="transactionId" value={transactionId} />
      {withReason ? (
        <Input
          name="reason"
          placeholder="Motivo (opcional)"
          className="h-8 w-56 text-xs"
        />
      ) : null}
      <SubmitButton
        variant="destructive"
        size="sm"
        className="gap-1.5"
        pendingLabel="Cancelando..."
      >
        <XCircle className="size-3.5" aria-hidden="true" />
        Cancelar transação
      </SubmitButton>
      {state.status === "error" && state.message ? (
        <span className="max-w-56 text-right text-xs text-destructive">
          {state.message}
        </span>
      ) : null}
    </form>
  );
}
