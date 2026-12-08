"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Decimal from "decimal.js";
import { Loader2, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";

import { FieldError } from "@/components/shared/field-error";
import { FormAlert } from "@/components/shared/form-alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createInvoiceAction } from "@/features/invoices/actions";
import {
  invoiceFormSchema,
  type InvoiceFormInput,
} from "@/features/invoices/schemas";
import { addDaysToCivilDate, todayCivilDate } from "@/lib/date";
import { formatCurrency } from "@/lib/format";
import { parseAmountToCents } from "@/lib/money";
import { initialActionState } from "@/types/actions";

const SELECT_CLASS =
  "h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30";

type InvoiceFormProps = {
  customers: Array<{ id: string; name: string }>;
};

export function InvoiceForm({ customers }: InvoiceFormProps) {
  const [state, setState] = useState(initialActionState);
  const [pending, startTransition] = useTransition();
  const today = todayCivilDate();

  const form = useForm<InvoiceFormInput>({
    resolver: zodResolver(invoiceFormSchema),
    defaultValues: {
      customerId: customers[0]?.id ?? "",
      description: "",
      issueDate: today,
      dueDate: addDaysToCivilDate(today, 30),
      discount: "",
      items: [{ description: "", quantity: "1", unitPrice: "" }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "items",
  });

  const items = useWatch({ control: form.control, name: "items" }) ?? [];
  const discountValue = useWatch({ control: form.control, name: "discount" });

  const subtotal = items.reduce((total, item) => {
    const unitPriceCents = parseAmountToCents(item?.unitPrice ?? "");
    const quantity = Number((item?.quantity ?? "").replace(",", "."));

    if (
      unitPriceCents === null ||
      !Number.isFinite(quantity) ||
      quantity <= 0
    ) {
      return total;
    }

    return total.plus(
      new Decimal(unitPriceCents)
        .div(100)
        .times(quantity)
        .toDecimalPlaces(2, Decimal.ROUND_HALF_UP),
    );
  }, new Decimal(0));

  const discountCents =
    parseAmountToCents(discountValue ?? "", { allowZero: true }) ?? 0;
  const discount = new Decimal(discountCents).div(100);
  const total = subtotal.minus(discount);

  const onSubmit = form.handleSubmit((values) => {
    const formData = new FormData();

    for (const [key, value] of Object.entries(values)) {
      if (key === "items") {
        continue;
      }

      formData.set(key, String(value ?? ""));
    }

    formData.set("items", JSON.stringify(values.items));

    startTransition(async () => {
      const result = await createInvoiceAction(initialActionState, formData);
      setState(result);
    });
  });

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <FormAlert state={state} />

      <div className="space-y-1.5">
        <Label htmlFor="customerId">Cliente</Label>
        <select
          id="customerId"
          className={SELECT_CLASS}
          {...form.register("customerId")}
        >
          <option value="">Selecione um cliente</option>
          {customers.map((customer) => (
            <option key={customer.id} value={customer.id}>
              {customer.name}
            </option>
          ))}
        </select>
        <FieldError
          messages={
            form.formState.errors.customerId?.message
              ? [form.formState.errors.customerId.message]
              : undefined
          }
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="issueDate">Emissão</Label>
          <Input
            id="issueDate"
            type="date"
            {...form.register("issueDate")}
            aria-invalid={Boolean(form.formState.errors.issueDate)}
          />
          <FieldError
            messages={
              form.formState.errors.issueDate?.message
                ? [form.formState.errors.issueDate.message]
                : undefined
            }
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="dueDate">Vencimento</Label>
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
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="description">Descrição da cobrança</Label>
        <Input
          id="description"
          placeholder="Landing page e manutenção mensal"
          {...form.register("description")}
        />
        <FieldError
          messages={
            form.formState.errors.description?.message
              ? [form.formState.errors.description.message]
              : undefined
          }
        />
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-medium">Itens</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-1.5"
            onClick={() =>
              append({ description: "", quantity: "1", unitPrice: "" })
            }
          >
            <Plus className="size-3.5" aria-hidden="true" />
            Adicionar item
          </Button>
        </div>

        <div className="space-y-3">
          {fields.map((field, index) => {
            const item = items[index];
            const unitPriceCents = parseAmountToCents(item?.unitPrice ?? "");
            const quantity = Number((item?.quantity ?? "").replace(",", "."));
            const lineTotal =
              unitPriceCents !== null &&
              Number.isFinite(quantity) &&
              quantity > 0
                ? new Decimal(unitPriceCents)
                    .div(100)
                    .times(quantity)
                    .toDecimalPlaces(2, Decimal.ROUND_HALF_UP)
                    .toFixed(2)
                : "0.00";

            return (
              <div
                key={field.id}
                className="rounded-xl border border-border/70 p-3"
              >
                <div className="grid gap-3 sm:grid-cols-[1fr_90px_130px_auto]">
                  <div className="space-y-1">
                    <Label htmlFor={`item-${index}-description`}>
                      Descrição
                    </Label>
                    <Input
                      id={`item-${index}-description`}
                      placeholder="Landing page"
                      {...form.register(`items.${index}.description`)}
                    />
                    <FieldError
                      messages={
                        form.formState.errors.items?.[index]?.description
                          ?.message
                          ? [
                              form.formState.errors.items[index].description
                                .message as string,
                            ]
                          : undefined
                      }
                    />
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor={`item-${index}-quantity`}>Qtd.</Label>
                    <Input
                      id={`item-${index}-quantity`}
                      inputMode="decimal"
                      {...form.register(`items.${index}.quantity`)}
                    />
                    <FieldError
                      messages={
                        form.formState.errors.items?.[index]?.quantity?.message
                          ? [
                              form.formState.errors.items[index].quantity
                                .message as string,
                            ]
                          : undefined
                      }
                    />
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor={`item-${index}-unitPrice`}>
                      Preço unit.
                    </Label>
                    <Input
                      id={`item-${index}-unitPrice`}
                      inputMode="decimal"
                      placeholder="0,00"
                      {...form.register(`items.${index}.unitPrice`)}
                    />
                    <FieldError
                      messages={
                        form.formState.errors.items?.[index]?.unitPrice?.message
                          ? [
                              form.formState.errors.items[index].unitPrice
                                .message as string,
                            ]
                          : undefined
                      }
                    />
                  </div>

                  <div className="flex items-end justify-between gap-2 sm:flex-col sm:items-end">
                    <p className="text-sm font-medium">
                      {formatCurrency(lineTotal)}
                    </p>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="gap-1.5 text-muted-foreground"
                      onClick={() => remove(index)}
                      disabled={fields.length === 1}
                    >
                      <Trash2 className="size-3.5" aria-hidden="true" />
                      Remover
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {form.formState.errors.items?.message ? (
          <p className="text-xs text-destructive">
            {form.formState.errors.items.message}
          </p>
        ) : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="discount">Desconto (BRL)</Label>
          <Input
            id="discount"
            inputMode="decimal"
            placeholder="0,00"
            {...form.register("discount")}
            aria-invalid={Boolean(form.formState.errors.discount)}
          />
          <FieldError
            messages={
              form.formState.errors.discount?.message
                ? [form.formState.errors.discount.message]
                : undefined
            }
          />
        </div>

        <div className="space-y-2 rounded-xl border border-border/70 bg-muted/30 p-3 text-sm">
          <div className="flex items-center justify-between gap-3">
            <span className="text-muted-foreground">Subtotal</span>
            <span>{formatCurrency(subtotal.toFixed(2))}</span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-muted-foreground">Desconto</span>
            <span>{formatCurrency(discount.toFixed(2))}</span>
          </div>
          <div className="flex items-center justify-between gap-3 border-t border-border/60 pt-2 font-medium">
            <span>Total</span>
            <span>{formatCurrency(total.toFixed(2))}</span>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" size="lg" className="h-10" disabled={pending}>
          {pending ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              Criando...
            </>
          ) : (
            "Criar cobrança"
          )}
        </Button>
        <Link
          href="/invoices"
          className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        >
          Cancelar
        </Link>
      </div>
    </form>
  );
}
