"use client";

import { Archive, RotateCcw } from "lucide-react";
import { useActionState } from "react";

import { SubmitButton } from "@/components/shared/submit-button";
import { toggleCustomerArchivedAction } from "@/features/customers/actions";
import { initialActionState } from "@/types/actions";

export function CustomerArchiveButton({
  customerId,
  customerName,
  archived,
}: {
  customerId: string;
  customerName: string;
  archived: boolean;
}) {
  const [state, formAction] = useActionState(
    toggleCustomerArchivedAction,
    initialActionState,
  );

  return (
    <form
      action={formAction}
      onSubmit={(event) => {
        if (
          !archived &&
          !window.confirm(
            `Arquivar o cliente ${customerName}? O histórico financeiro será preservado.`,
          )
        ) {
          event.preventDefault();
        }
      }}
      className="flex flex-col items-end gap-1"
    >
      <input type="hidden" name="customerId" value={customerId} />
      <input
        type="hidden"
        name="archived"
        value={archived ? "false" : "true"}
      />
      <SubmitButton
        variant="outline"
        size="sm"
        className="gap-1.5"
        pendingLabel="Salvando..."
      >
        {archived ? (
          <>
            <RotateCcw className="size-3.5" aria-hidden="true" />
            Reativar
          </>
        ) : (
          <>
            <Archive className="size-3.5" aria-hidden="true" />
            Arquivar
          </>
        )}
      </SubmitButton>
      {state.status === "error" && state.message ? (
        <span className="max-w-48 text-right text-xs text-destructive">
          {state.message}
        </span>
      ) : null}
    </form>
  );
}
