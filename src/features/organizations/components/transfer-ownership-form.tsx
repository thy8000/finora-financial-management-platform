"use client";

import { useActionState } from "react";

import { FormAlert } from "@/components/shared/form-alert";
import { SubmitButton } from "@/components/shared/submit-button";
import { Label } from "@/components/ui/label";
import { transferOwnershipAction } from "@/features/organizations/actions";
import { initialActionState } from "@/types/actions";

type TransferOwnershipFormProps = {
  members: Array<{
    id: string;
    name: string | null;
    email: string;
  }>;
};

export function TransferOwnershipForm({ members }: TransferOwnershipFormProps) {
  const [state, formAction] = useActionState(
    transferOwnershipAction,
    initialActionState,
  );

  if (members.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Convide outra pessoa antes de transferir a propriedade.
      </p>
    );
  }

  return (
    <form
      action={formAction}
      className="space-y-4"
      onSubmit={(event) => {
        if (
          !window.confirm(
            "Transferir a propriedade? Você passará a ser administrador e não poderá desfazer sozinho.",
          )
        ) {
          event.preventDefault();
        }
      }}
    >
      <FormAlert state={state} />

      <div className="space-y-1.5">
        <Label htmlFor="new-owner">Novo proprietário</Label>
        <select
          id="new-owner"
          name="membershipId"
          className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
          required
          defaultValue=""
        >
          <option value="" disabled>
            Selecione um membro
          </option>
          {members.map((member) => (
            <option key={member.id} value={member.id}>
              {member.name ? `${member.name} (${member.email})` : member.email}
            </option>
          ))}
        </select>
      </div>

      <SubmitButton
        variant="outline"
        size="lg"
        className="h-10"
        pendingLabel="Transferindo..."
      >
        Transferir propriedade
      </SubmitButton>
    </form>
  );
}
