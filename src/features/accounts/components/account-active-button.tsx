"use client";

import { Archive, RotateCcw } from "lucide-react";
import { useActionState } from "react";

import { SubmitButton } from "@/components/shared/submit-button";
import { toggleAccountActiveAction } from "@/features/accounts/actions";
import { initialActionState } from "@/types/actions";

export function AccountActiveButton({
  accountId,
  isActive,
  accountName,
}: {
  accountId: string;
  isActive: boolean;
  accountName: string;
}) {
  const [state, formAction] = useActionState(
    toggleAccountActiveAction,
    initialActionState,
  );

  return (
    <form
      action={formAction}
      onSubmit={(event) => {
        if (
          isActive &&
          !window.confirm(
            `Arquivar a conta ${accountName}? Ela deixará de aparecer em novos lançamentos.`,
          )
        ) {
          event.preventDefault();
        }
      }}
      className="flex flex-col items-end gap-1"
    >
      <input type="hidden" name="accountId" value={accountId} />
      <input
        type="hidden"
        name="isActive"
        value={isActive ? "false" : "true"}
      />
      <SubmitButton
        variant="outline"
        size="sm"
        className="gap-1.5"
        pendingLabel="Salvando..."
      >
        {isActive ? (
          <>
            <Archive className="size-3.5" aria-hidden="true" />
            Arquivar
          </>
        ) : (
          <>
            <RotateCcw className="size-3.5" aria-hidden="true" />
            Reativar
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
