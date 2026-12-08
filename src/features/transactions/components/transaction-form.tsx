"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { useState, useTransition } from "react";
import { useForm, useWatch } from "react-hook-form";

import { FieldError } from "@/components/shared/field-error";
import { FormAlert } from "@/components/shared/form-alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  createTransactionAction,
  updateTransactionAction,
} from "@/features/transactions/actions";
import {
  createTransactionSchema,
  type CreateTransactionInput,
} from "@/features/transactions/schemas";
import { todayCivilDate } from "@/lib/date";
import { initialActionState } from "@/types/actions";

type AccountOption = {
  id: string;
  name: string;
};

type CategoryOption = {
  id: string;
  name: string;
  type: "INCOME" | "EXPENSE";
};

type TransactionFormProps = {
  mode: "create" | "edit";
  transactionId?: string;
  accounts: AccountOption[];
  categories: CategoryOption[];
  defaultValues?: Partial<CreateTransactionInput>;
};

const SELECT_CLASS =
  "h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30";

export function TransactionForm({
  mode,
  transactionId,
  accounts,
  categories,
  defaultValues,
}: TransactionFormProps) {
  const [state, setState] = useState(initialActionState);
  const [pending, startTransition] = useTransition();

  const form = useForm<CreateTransactionInput>({
    resolver: zodResolver(createTransactionSchema),
    defaultValues: {
      type: "EXPENSE",
      description: "",
      amount: "",
      transactionDate: todayCivilDate(),
      dueDate: "",
      status: "PENDING",
      financialAccountId: accounts[0]?.id ?? "",
      categoryId: "",
      paidAt: "",
      ...defaultValues,
    },
  });

  const type = useWatch({ control: form.control, name: "type" });
  const status = useWatch({ control: form.control, name: "status" });
  const categoryId = useWatch({ control: form.control, name: "categoryId" });
  const filteredCategories = categories.filter(
    (category) =>
      category.type === type || (categoryId && category.id === categoryId),
  );

  const onSubmit = form.handleSubmit((values) => {
    const formData = new FormData();

    for (const [key, value] of Object.entries(values)) {
      formData.set(key, String(value ?? ""));
    }

    if (mode === "edit" && transactionId) {
      formData.set("transactionId", transactionId);
    }

    startTransition(async () => {
      const result = (
        mode === "create" ? createTransactionAction : updateTransactionAction
      )(initialActionState, formData);
      setState(await result);
    });
  });

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <FormAlert state={state} />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="type">Tipo</Label>
          <select
            id="type"
            className={SELECT_CLASS}
            {...form.register("type", {
              onChange: () => form.setValue("categoryId", ""),
            })}
          >
            <option value="EXPENSE">Despesa</option>
            <option value="INCOME">Receita</option>
          </select>
          <FieldError
            messages={
              form.formState.errors.type?.message
                ? [form.formState.errors.type.message]
                : undefined
            }
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="status">Status</Label>
          <select
            id="status"
            className={SELECT_CLASS}
            {...form.register("status", {
              onChange: (event) => {
                if (event.target.value === "PENDING") {
                  form.setValue("paidAt", "");
                }
              },
            })}
          >
            <option value="PENDING">Pendente</option>
            <option value="PAID">Pago</option>
          </select>
          <FieldError
            messages={
              form.formState.errors.status?.message
                ? [form.formState.errors.status.message]
                : undefined
            }
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="description">Descrição</Label>
        <Input
          id="description"
          placeholder="Projeto site institucional"
          {...form.register("description")}
          aria-invalid={Boolean(form.formState.errors.description)}
        />
        <FieldError
          messages={
            form.formState.errors.description?.message
              ? [form.formState.errors.description.message]
              : undefined
          }
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="amount">Valor (BRL)</Label>
          <Input
            id="amount"
            inputMode="decimal"
            placeholder="1.234,56"
            {...form.register("amount")}
            aria-invalid={Boolean(form.formState.errors.amount)}
          />
          <FieldError
            messages={
              form.formState.errors.amount?.message
                ? [form.formState.errors.amount.message]
                : undefined
            }
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="transactionDate">Data da transação</Label>
          <Input
            id="transactionDate"
            type="date"
            {...form.register("transactionDate")}
            aria-invalid={Boolean(form.formState.errors.transactionDate)}
          />
          <FieldError
            messages={
              form.formState.errors.transactionDate?.message
                ? [form.formState.errors.transactionDate.message]
                : undefined
            }
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="financialAccountId">Conta</Label>
          <select
            id="financialAccountId"
            className={SELECT_CLASS}
            {...form.register("financialAccountId")}
          >
            <option value="">Selecione uma conta</option>
            {accounts.map((account) => (
              <option key={account.id} value={account.id}>
                {account.name}
              </option>
            ))}
          </select>
          <FieldError
            messages={
              form.formState.errors.financialAccountId?.message
                ? [form.formState.errors.financialAccountId.message]
                : undefined
            }
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="categoryId">Categoria</Label>
          <select
            id="categoryId"
            className={SELECT_CLASS}
            {...form.register("categoryId")}
          >
            <option value="">Sem categoria</option>
            {filteredCategories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
          <FieldError
            messages={
              form.formState.errors.categoryId?.message
                ? [form.formState.errors.categoryId.message]
                : undefined
            }
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="dueDate">Vencimento (opcional)</Label>
          <Input
            id="dueDate"
            type="date"
            {...form.register("dueDate")}
            aria-invalid={Boolean(form.formState.errors.dueDate)}
          />
          <FieldError
            messages={
              form.formState.errors.dueDate?.message
                ? [form.formState.errors.dueDate.message]
                : undefined
            }
          />
        </div>

        {status === "PAID" ? (
          <div className="space-y-1.5">
            <Label htmlFor="paidAt">Data do pagamento (opcional)</Label>
            <Input
              id="paidAt"
              type="date"
              {...form.register("paidAt")}
              aria-invalid={Boolean(form.formState.errors.paidAt)}
            />
            <FieldError
              messages={
                form.formState.errors.paidAt?.message
                  ? [form.formState.errors.paidAt.message]
                  : undefined
              }
            />
          </div>
        ) : null}
      </div>

      <p className="text-xs text-muted-foreground">
        Lançamentos pendentes não alteram o saldo realizado. Ao marcar como
        pago, a receita ou despesa passa a contar no saldo.
      </p>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" size="lg" className="h-10" disabled={pending}>
          {pending ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              Salvando...
            </>
          ) : mode === "create" ? (
            "Criar transação"
          ) : (
            "Salvar alterações"
          )}
        </Button>
        <Link
          href={
            mode === "edit" && transactionId
              ? `/transactions/${transactionId}`
              : "/transactions"
          }
          className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        >
          Cancelar
        </Link>
      </div>
    </form>
  );
}
