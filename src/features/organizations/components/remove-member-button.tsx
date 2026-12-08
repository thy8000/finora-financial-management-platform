"use client";

import { Trash2 } from "lucide-react";
import { useActionState } from "react";

import { SubmitButton } from "@/components/shared/submit-button";
import { removeMemberAction } from "@/features/organizations/actions";
import { initialActionState } from "@/types/actions";

export function RemoveMemberButton({
  membershipId,
  memberEmail,
}: {
  membershipId: string;
  memberEmail: string;
}) {
  const [state, formAction] = useActionState(
    removeMemberAction,
    initialActionState,
  );

  return (
    <form
      action={formAction}
      onSubmit={(event) => {
        if (
          !window.confirm(
            `Remover ${memberEmail} da organização? O histórico financeiro criado por essa pessoa será preservado.`,
          )
        ) {
          event.preventDefault();
        }
      }}
      className="flex items-center gap-2"
    >
      <input type="hidden" name="membershipId" value={membershipId} />
      <SubmitButton
        variant="destructive"
        size="sm"
        className="gap-1.5"
        pendingLabel="Removendo..."
      >
        <Trash2 className="size-3.5" aria-hidden="true" />
        Remover
      </SubmitButton>
      {state.status === "error" && state.message ? (
        <span className="text-xs text-destructive">{state.message}</span>
      ) : null}
    </form>
  );
}
