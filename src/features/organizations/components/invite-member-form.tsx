"use client";

import { useActionState } from "react";

import { FieldError } from "@/components/shared/field-error";
import { FormAlert } from "@/components/shared/form-alert";
import { SubmitButton } from "@/components/shared/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { inviteMemberAction } from "@/features/organizations/actions";
import { initialActionState } from "@/types/actions";

export function InviteMemberForm({
  canInviteAdmin,
}: {
  canInviteAdmin: boolean;
}) {
  const [state, formAction] = useActionState(
    inviteMemberAction,
    initialActionState,
  );

  return (
    <form action={formAction} className="space-y-4" noValidate>
      <FormAlert state={state} />

      <div className="grid gap-4 sm:grid-cols-[1fr_180px]">
        <div className="space-y-1.5">
          <Label htmlFor="invite-email">E-mail do convidado</Label>
          <Input
            id="invite-email"
            name="email"
            type="email"
            placeholder="pessoa@empresa.com"
            aria-invalid={Boolean(state.fieldErrors?.email)}
            required
          />
          <FieldError messages={state.fieldErrors?.email} />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="invite-role">Papel</Label>
          <select
            id="invite-role"
            name="role"
            defaultValue="MEMBER"
            className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50 dark:bg-input/30"
          >
            <option value="MEMBER">Membro</option>
            {canInviteAdmin ? (
              <option value="ADMIN">Administrador</option>
            ) : null}
          </select>
          <FieldError messages={state.fieldErrors?.role} />
        </div>
      </div>

      <SubmitButton size="lg" className="h-10" pendingLabel="Convidando...">
        Enviar convite
      </SubmitButton>
    </form>
  );
}
