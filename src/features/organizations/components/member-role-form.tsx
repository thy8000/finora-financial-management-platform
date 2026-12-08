"use client";

import { useActionState } from "react";

import { SubmitButton } from "@/components/shared/submit-button";
import { updateMemberRoleAction } from "@/features/organizations/actions";
import { initialActionState } from "@/types/actions";

type MemberRoleFormProps = {
  membershipId: string;
  currentRole: "ADMIN" | "MEMBER";
};

export function MemberRoleForm({
  membershipId,
  currentRole,
}: MemberRoleFormProps) {
  const [state, formAction] = useActionState(
    updateMemberRoleAction,
    initialActionState,
  );

  return (
    <form action={formAction} className="flex items-center gap-2">
      <input type="hidden" name="membershipId" value={membershipId} />
      <select
        name="role"
        defaultValue={currentRole}
        aria-label="Papel do membro"
        className="h-8 rounded-lg border border-input bg-transparent px-2 text-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
      >
        <option value="MEMBER">Membro</option>
        <option value="ADMIN">Administrador</option>
      </select>
      <SubmitButton variant="outline" size="sm" pendingLabel="...">
        Salvar
      </SubmitButton>
      {state.message ? (
        <span
          className={
            state.status === "error"
              ? "text-xs text-destructive"
              : "text-xs text-primary"
          }
        >
          {state.message}
        </span>
      ) : null}
    </form>
  );
}
