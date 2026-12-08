"use client";

import { useActionState } from "react";

import { FieldError } from "@/components/shared/field-error";
import { FormAlert } from "@/components/shared/form-alert";
import { SubmitButton } from "@/components/shared/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updateOrganizationAction } from "@/features/organizations/actions";
import { initialActionState } from "@/types/actions";

type OrganizationSettingsFormProps = {
  defaultValues: {
    name: string;
    document: string;
    email: string;
    phone: string;
  };
  canEdit: boolean;
};

export function OrganizationSettingsForm({
  defaultValues,
  canEdit,
}: OrganizationSettingsFormProps) {
  const [state, formAction] = useActionState(
    updateOrganizationAction,
    initialActionState,
  );

  return (
    <form action={formAction} className="space-y-4" noValidate>
      <FormAlert state={state} />

      <div className="space-y-1.5">
        <Label htmlFor="name">Nome</Label>
        <Input
          id="name"
          name="name"
          defaultValue={defaultValues.name}
          aria-invalid={Boolean(state.fieldErrors?.name)}
          disabled={!canEdit}
          required
        />
        <FieldError messages={state.fieldErrors?.name} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="document">CPF/CNPJ</Label>
          <Input
            id="document"
            name="document"
            placeholder="00.000.000/0000-00"
            defaultValue={defaultValues.document}
            disabled={!canEdit}
          />
          <FieldError messages={state.fieldErrors?.document} />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="phone">Telefone</Label>
          <Input
            id="phone"
            name="phone"
            defaultValue={defaultValues.phone}
            disabled={!canEdit}
          />
          <FieldError messages={state.fieldErrors?.phone} />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="email">E-mail</Label>
        <Input
          id="email"
          name="email"
          type="email"
          defaultValue={defaultValues.email}
          aria-invalid={Boolean(state.fieldErrors?.email)}
          disabled={!canEdit}
        />
        <FieldError messages={state.fieldErrors?.email} />
      </div>

      {canEdit ? (
        <SubmitButton size="lg" className="h-10" pendingLabel="Salvando...">
          Salvar alterações
        </SubmitButton>
      ) : (
        <p className="text-sm text-muted-foreground">
          Seu papel não permite editar os dados da organização.
        </p>
      )}
    </form>
  );
}
