"use client";

import { useActionState } from "react";

import { FieldError } from "@/components/shared/field-error";
import { FormAlert } from "@/components/shared/form-alert";
import { SubmitButton } from "@/components/shared/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { registerPaymentAction } from "@/features/invoices/actions";
import { todayCivilDate } from "@/lib/date";
import { initialActionState } from "@/types/actions";

const METHOD_OPTIONS = [
  { value: "PIX", label: "Pix" },
  { value: "BANK_TRANSFER", label: "Transferência bancária" },
  { value: "CASH", label: "Dinheiro" },
  { value: "CREDIT_CARD", label: "Cartão de crédito" },
  { value: "DEBIT_CARD", label: "Cartão de débito" },
  { value: "BOLETO", label: "Boleto" },
  { value: "OTHER", label: "Outro" },
] as const;

const SELECT_CLASS =
  "h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30";

type PaymentFormProps = {
  invoiceId: string;
  remaining: string;
  idempotencyKey: string;
  accounts: Array<{ id: string; name: string }>;
};

export function PaymentForm({
  invoiceId,
  remaining,
  idempotencyKey,
  accounts,
}: PaymentFormProps) {
  const [state, formAction] = useActionState(
    registerPaymentAction,
    initialActionState,
  );

  return (
    <form action={formAction} className="space-y-4" noValidate>
      <input type="hidden" name="invoiceId" value={invoiceId} />
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />

      <FormAlert state={state} />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="payment-amount">Valor do pagamento (BRL)</Label>
          <Input
            id="payment-amount"
            name="amount"
            inputMode="decimal"
            defaultValue={remaining.replace(".", ",")}
            aria-invalid={Boolean(state.fieldErrors?.amount)}
            required
          />
          <FieldError messages={state.fieldErrors?.amount} />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="payment-paidAt">Data do pagamento</Label>
          <Input
            id="payment-paidAt"
            name="paidAt"
            type="date"
            defaultValue={todayCivilDate()}
            aria-invalid={Boolean(state.fieldErrors?.paidAt)}
            required
          />
          <FieldError messages={state.fieldErrors?.paidAt} />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="payment-method">Forma de pagamento</Label>
          <select
            id="payment-method"
            name="method"
            defaultValue="PIX"
            className={SELECT_CLASS}
          >
            {METHOD_OPTIONS.map((method) => (
              <option key={method.value} value={method.value}>
                {method.label}
              </option>
            ))}
          </select>
          <FieldError messages={state.fieldErrors?.method} />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="payment-account">Conta de destino</Label>
          <select
            id="payment-account"
            name="financialAccountId"
            defaultValue={accounts[0]?.id ?? ""}
            className={SELECT_CLASS}
            required
          >
            <option value="">Selecione uma conta</option>
            {accounts.map((account) => (
              <option key={account.id} value={account.id}>
                {account.name}
              </option>
            ))}
          </select>
          <FieldError messages={state.fieldErrors?.financialAccountId} />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="payment-reference">Referência (opcional)</Label>
        <Input
          id="payment-reference"
          name="reference"
          placeholder="ID da transação, comprovante..."
          aria-invalid={Boolean(state.fieldErrors?.reference)}
        />
        <FieldError messages={state.fieldErrors?.reference} />
      </div>

      <SubmitButton size="lg" className="h-10" pendingLabel="Registrando...">
        Registrar pagamento
      </SubmitButton>
    </form>
  );
}
