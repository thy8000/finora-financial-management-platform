"use client";

import Link from "next/link";
import { useActionState } from "react";

import { FieldError } from "@/components/shared/field-error";
import { FormAlert } from "@/components/shared/form-alert";
import { SubmitButton } from "@/components/shared/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  createCustomerAction,
  updateCustomerAction,
} from "@/features/customers/actions";
import { initialActionState } from "@/types/actions";

type CustomerFormProps = {
  mode: "create" | "edit";
  customer?: {
    id: string;
    name: string;
    email: string | null;
    phone: string | null;
    document: string | null;
    street: string | null;
    number: string | null;
    complement: string | null;
    district: string | null;
    city: string | null;
    state: string | null;
    zipCode: string | null;
    notes: string | null;
  };
};

export function CustomerForm({ mode, customer }: CustomerFormProps) {
  const [state, formAction] = useActionState(
    mode === "create" ? createCustomerAction : updateCustomerAction,
    initialActionState,
  );

  return (
    <form action={formAction} className="space-y-5" noValidate>
      {customer ? (
        <input type="hidden" name="customerId" value={customer.id} />
      ) : null}

      <FormAlert state={state} />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="name">Nome</Label>
          <Input
            id="name"
            name="name"
            defaultValue={customer?.name}
            placeholder="Studio Aurora"
            aria-invalid={Boolean(state.fieldErrors?.name)}
            required
            autoFocus
          />
          <FieldError messages={state.fieldErrors?.name} />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="email">E-mail</Label>
          <Input
            id="email"
            name="email"
            type="email"
            defaultValue={customer?.email ?? ""}
            aria-invalid={Boolean(state.fieldErrors?.email)}
          />
          <FieldError messages={state.fieldErrors?.email} />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="phone">Telefone</Label>
          <Input
            id="phone"
            name="phone"
            defaultValue={customer?.phone ?? ""}
            aria-invalid={Boolean(state.fieldErrors?.phone)}
          />
          <FieldError messages={state.fieldErrors?.phone} />
        </div>

        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="document">CPF/CNPJ</Label>
          <Input
            id="document"
            name="document"
            defaultValue={customer?.document ?? ""}
            placeholder="00.000.000/0000-00"
            aria-invalid={Boolean(state.fieldErrors?.document)}
          />
          <FieldError messages={state.fieldErrors?.document} />
        </div>
      </div>

      <div className="space-y-3">
        <p className="text-sm font-medium">Endereço</p>

        <div className="grid gap-4 sm:grid-cols-[1fr_120px]">
          <div className="space-y-1.5">
            <Label htmlFor="street">Rua</Label>
            <Input
              id="street"
              name="street"
              defaultValue={customer?.street ?? ""}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="number">Número</Label>
            <Input
              id="number"
              name="number"
              defaultValue={customer?.number ?? ""}
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="complement">Complemento</Label>
            <Input
              id="complement"
              name="complement"
              defaultValue={customer?.complement ?? ""}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="district">Bairro</Label>
            <Input
              id="district"
              name="district"
              defaultValue={customer?.district ?? ""}
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-[1fr_100px_140px]">
          <div className="space-y-1.5">
            <Label htmlFor="city">Cidade</Label>
            <Input id="city" name="city" defaultValue={customer?.city ?? ""} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="state">UF</Label>
            <Input
              id="state"
              name="state"
              maxLength={2}
              defaultValue={customer?.state ?? ""}
            />
            <FieldError messages={state.fieldErrors?.state} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="zipCode">CEP</Label>
            <Input
              id="zipCode"
              name="zipCode"
              defaultValue={customer?.zipCode ?? ""}
              placeholder="00000-000"
            />
            <FieldError messages={state.fieldErrors?.zipCode} />
          </div>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="notes">Observações</Label>
        <textarea
          id="notes"
          name="notes"
          defaultValue={customer?.notes ?? ""}
          rows={3}
          className="w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
        />
        <FieldError messages={state.fieldErrors?.notes} />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton size="lg" className="h-10" pendingLabel="Salvando...">
          {mode === "create" ? "Criar cliente" : "Salvar alterações"}
        </SubmitButton>
        <Link
          href={customer ? `/customers/${customer.id}` : "/customers"}
          className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        >
          Cancelar
        </Link>
      </div>
    </form>
  );
}
