"use client";

import { useActionState } from "react";

import { FormAlert } from "@/components/shared/form-alert";
import { SubmitButton } from "@/components/shared/submit-button";
import { acceptInvitationAction } from "@/features/organizations/actions";
import { initialActionState } from "@/types/actions";

export function AcceptInvitationForm({ token }: { token: string }) {
  const [state, formAction] = useActionState(
    acceptInvitationAction,
    initialActionState,
  );

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="token" value={token} />
      <FormAlert state={state} />
      <SubmitButton
        className="h-10 w-full"
        size="lg"
        pendingLabel="Aceitando..."
      >
        Aceitar convite
      </SubmitButton>
    </form>
  );
}
