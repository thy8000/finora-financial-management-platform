"use client";

import { XCircle } from "lucide-react";
import { useActionState } from "react";

import { SubmitButton } from "@/components/shared/submit-button";
import { cancelInvoiceAction } from "@/features/invoices/actions";
import { initialActionState } from "@/types/actions";

export function InvoiceCancelButton({
  invoiceId,
  invoiceNumber,
}: {
  invoiceId: string;
  invoiceNumber: string;
}) {
  const [state, formAction] = useActionState(
    cancelInvoiceAction,
    initialActionState,
  );

  return (
    <form
      action={formAction}
      onSubmit={(event) => {
        if (
          !window.confirm(
            `Cancelar a cobrança ${invoiceNumber}? Esta ação não pode ser desfeita.`,
          )
        ) {
          event.preventDefault();
        }
      }}
      className="flex flex-col items-end gap-1"
    >
      <input type="hidden" name="invoiceId" value={invoiceId} />
      <SubmitButton
        variant="destructive"
        size="sm"
        className="gap-1.5"
        pendingLabel="Cancelando..."
      >
        <XCircle className="size-3.5" aria-hidden="true" />
        Cancelar cobrança
      </SubmitButton>
      {state.status === "error" && state.message ? (
        <span className="max-w-56 text-right text-xs text-destructive">
          {state.message}
        </span>
      ) : null}
    </form>
  );
}
