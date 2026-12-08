"use client";

import Link from "next/link";
import { useActionState } from "react";

import { FieldError } from "@/components/shared/field-error";
import { FormAlert } from "@/components/shared/form-alert";
import { SubmitButton } from "@/components/shared/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  createCategoryAction,
  updateCategoryAction,
} from "@/features/categories/actions";
import { initialActionState } from "@/types/actions";

type CategoryFormProps = {
  mode: "create" | "edit";
  category?: {
    id: string;
    name: string;
    type: "INCOME" | "EXPENSE";
    color: string | null;
  };
  hasTransactions?: boolean;
};

export function CategoryForm({
  mode,
  category,
  hasTransactions = false,
}: CategoryFormProps) {
  const [state, formAction] = useActionState(
    mode === "create" ? createCategoryAction : updateCategoryAction,
    initialActionState,
  );
  const typeLocked = mode === "edit" && hasTransactions;

  return (
    <form action={formAction} className="space-y-4" noValidate>
      {category ? (
        <input type="hidden" name="categoryId" value={category.id} />
      ) : null}

      <FormAlert state={state} />

      <div className="space-y-1.5">
        <Label htmlFor="name">Nome da categoria</Label>
        <Input
          id="name"
          name="name"
          defaultValue={category?.name}
          placeholder="Serviços"
          aria-invalid={Boolean(state.fieldErrors?.name)}
          required
          autoFocus
        />
        <FieldError messages={state.fieldErrors?.name} />
      </div>

      <div className="grid gap-4 sm:grid-cols-[1fr_120px]">
        <div className="space-y-1.5">
          <Label htmlFor="type">Tipo</Label>
          {typeLocked ? (
            <>
              <input type="hidden" name="type" value={category?.type} />
              <select
                id="type"
                value={category?.type}
                disabled
                className="h-8 w-full rounded-lg border border-input bg-muted px-2.5 text-sm text-muted-foreground"
              >
                <option value="INCOME">Receita</option>
                <option value="EXPENSE">Despesa</option>
              </select>
              <p className="text-xs text-muted-foreground">
                O tipo não pode mudar porque já existem transações.
              </p>
            </>
          ) : (
            <select
              id="type"
              name="type"
              defaultValue={category?.type ?? "EXPENSE"}
              className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
            >
              <option value="INCOME">Receita</option>
              <option value="EXPENSE">Despesa</option>
            </select>
          )}
          <FieldError messages={state.fieldErrors?.type} />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="color">Cor</Label>
          <input
            id="color"
            name="color"
            type="color"
            defaultValue={category?.color ?? "#0f8a6b"}
            className="h-8 w-full rounded-lg border border-input bg-transparent p-1"
          />
          <FieldError messages={state.fieldErrors?.color} />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton size="lg" className="h-10" pendingLabel="Salvando...">
          {mode === "create" ? "Criar categoria" : "Salvar alterações"}
        </SubmitButton>
        <Link
          href="/categories"
          className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        >
          Cancelar
        </Link>
      </div>
    </form>
  );
}
