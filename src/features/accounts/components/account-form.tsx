"use client";

import Link from "next/link";
import { useActionState } from "react";

import { FieldError } from "@/components/shared/field-error";
import { FormAlert } from "@/components/shared/form-alert";
import { SubmitButton } from "@/components/shared/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  createAccountAction,
  updateAccountAction,
} from "@/features/accounts/actions";
import { initialActionState } from "@/types/actions";

const ACCOUNT_TYPES = [
  { value: "CHECKING", label: "Conta corrente" },
  { value: "SAVINGS", label: "Poupança" },
  { value: "CASH", label: "Caixa" },
  { value: "INVESTMENT", label: "Investimento" },
  { value: "OTHER", label: "Outra" },
] as const;

type AccountFormProps = {
  mode: "create" | "edit";
  account?: {
    id: string;
    name: string;
    type: string;
    initialBalance: string;
  };
};

export function AccountForm({ mode, account }: AccountFormProps) {
  const [state, formAction] = useActionState(
    mode === "create" ? createAccountAction : updateAccountAction,
    initialActionState,
  );

  return (
    <form action={formAction} className="space-y-4" noValidate>
      {account ? (
        <input type="hidden" name="accountId" value={account.id} />
      ) : null}

      <FormAlert state={state} />

      <div className="space-y-1.5">
        <Label htmlFor="name">Nome da conta</Label>
        <Input
          id="name"
          name="name"
          defaultValue={account?.name}
          placeholder="Conta principal"
          aria-invalid={Boolean(state.fieldErrors?.name)}
          required
          autoFocus
        />
        <FieldError messages={state.fieldErrors?.name} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="type">Tipo</Label>
          <select
            id="type"
            name="type"
            defaultValue={account?.type ?? "CHECKING"}
            className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
          >
            {ACCOUNT_TYPES.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </select>
          <FieldError messages={state.fieldErrors?.type} />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="initialBalance">Saldo inicial (BRL)</Label>
          <Input
            id="initialBalance"
            name="initialBalance"
            inputMode="decimal"
            defaultValue={account?.initialBalance.replace(".", ",")}
            placeholder="0,00"
            aria-invalid={Boolean(state.fieldErrors?.initialBalance)}
            required
          />
          <FieldError messages={state.fieldErrors?.initialBalance} />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton size="lg" className="h-10" pendingLabel="Salvando...">
          {mode === "create" ? "Criar conta" : "Salvar alterações"}
        </SubmitButton>
        <Link
          href="/accounts"
          className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        >
          Cancelar
        </Link>
      </div>
    </form>
  );
}
