"use client";

import { RotateCw, X } from "lucide-react";
import { useActionState } from "react";

import { SubmitButton } from "@/components/shared/submit-button";
import {
  resendInvitationAction,
  revokeInvitationAction,
} from "@/features/organizations/actions";
import { initialActionState } from "@/types/actions";

export function InvitationActions({ invitationId }: { invitationId: string }) {
  const [resendState, resendAction] = useActionState(
    resendInvitationAction,
    initialActionState,
  );
  const [revokeState, revokeAction] = useActionState(
    revokeInvitationAction,
    initialActionState,
  );

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex items-center gap-2">
        <form action={resendAction}>
          <input type="hidden" name="invitationId" value={invitationId} />
          <SubmitButton
            variant="outline"
            size="sm"
            className="gap-1.5"
            pendingLabel="Enviando..."
          >
            <RotateCw className="size-3.5" aria-hidden="true" />
            Reenviar
          </SubmitButton>
        </form>

        <form action={revokeAction}>
          <input type="hidden" name="invitationId" value={invitationId} />
          <SubmitButton
            variant="ghost"
            size="sm"
            className="gap-1.5 text-muted-foreground"
            pendingLabel="Cancelando..."
          >
            <X className="size-3.5" aria-hidden="true" />
            Cancelar
          </SubmitButton>
        </form>
      </div>

      {resendState.message ? (
        <span
          className={
            resendState.status === "error"
              ? "text-xs text-destructive"
              : "text-xs text-primary"
          }
        >
          {resendState.message}
        </span>
      ) : null}
      {revokeState.message ? (
        <span
          className={
            revokeState.status === "error"
              ? "text-xs text-destructive"
              : "text-xs text-primary"
          }
        >
          {revokeState.message}
        </span>
      ) : null}
    </div>
  );
}
