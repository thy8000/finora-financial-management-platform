"use client";

import { Archive } from "lucide-react";
import { useActionState } from "react";

import { FormAlert } from "@/components/shared/form-alert";
import { SubmitButton } from "@/components/shared/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { archiveOrganizationAction } from "@/features/organizations/actions";
import { initialActionState } from "@/types/actions";

export function ArchiveOrganizationForm({
  organizationName,
}: {
  organizationName: string;
}) {
  const [state, formAction] = useActionState(
    archiveOrganizationAction,
    initialActionState,
  );

  return (
    <form
      action={formAction}
      className="space-y-4"
      onSubmit={(event) => {
        if (
          !window.confirm(
            "Arquivar a organização? Os dados financeiros serão preservados, mas o acesso será encerrado.",
          )
        ) {
          event.preventDefault();
        }
      }}
    >
      <FormAlert state={state} />

      <div className="space-y-1.5">
        <Label htmlFor="confirmName">
          Digite <span className="font-mono">{organizationName}</span> para
          confirmar
        </Label>
        <Input
          id="confirmName"
          name="confirmName"
          placeholder={organizationName}
          autoComplete="off"
          required
        />
      </div>

      <SubmitButton
        variant="destructive"
        size="lg"
        className="h-10 gap-2"
        pendingLabel="Arquivando..."
      >
        <Archive className="size-4" aria-hidden="true" />
        Arquivar organização
      </SubmitButton>
    </form>
  );
}
