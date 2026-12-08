"use client";

import { useActionState } from "react";

import { FieldError } from "@/components/shared/field-error";
import { FormAlert } from "@/components/shared/form-alert";
import { SubmitButton } from "@/components/shared/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createOrganizationAction } from "@/features/organizations/actions";
import { initialActionState } from "@/types/actions";

export function CreateOrganizationForm() {
  const [state, formAction] = useActionState(
    createOrganizationAction,
    initialActionState,
  );

  return (
    <form action={formAction} className="space-y-4" noValidate>
      <FormAlert state={state} />

      <div className="space-y-1.5">
        <Label htmlFor="name">Nome da organização</Label>
        <Input
          id="name"
          name="name"
          placeholder="Minha Empresa"
          autoComplete="organization"
          aria-invalid={Boolean(state.fieldErrors?.name)}
          required
          autoFocus
        />
        <FieldError messages={state.fieldErrors?.name} />
      </div>

      <p className="text-xs text-muted-foreground">
        Você será o proprietário e poderá convidar outros membros depois.
      </p>

      <SubmitButton
        className="h-10 w-full"
        size="lg"
        pendingLabel="Criando organização..."
      >
        Criar organização
      </SubmitButton>
    </form>
  );
}
