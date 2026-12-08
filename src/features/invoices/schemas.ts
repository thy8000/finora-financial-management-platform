import Decimal from "decimal.js";
import { z } from "zod";

import { parseAmountToCents } from "@/lib/money";

const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Informe uma data válida.");

const quantitySchema = z
  .string()
  .trim()
  .min(1, "Informe a quantidade.")
  .refine((value) => {
    const normalized = value.replace(",", ".");

    if (!/^\d+(\.\d{1,3})?$/.test(normalized)) {
      return false;
    }

    return new Decimal(normalized).gt(0);
  }, "Quantidade inválida.");

const unitPriceSchema = z
  .string()
  .trim()
  .min(1, "Informe o preço unitário.")
  .refine(
    (value) => parseAmountToCents(value) !== null,
    "Preço unitário inválido.",
  );

export const invoiceItemSchema = z.object({
  description: z
    .string()
    .trim()
    .min(1, "Descreva o item.")
    .max(160, "A descrição deve ter no máximo 160 caracteres."),
  quantity: quantitySchema,
  unitPrice: unitPriceSchema,
});

export const invoiceFormSchema = z
  .object({
    customerId: z.string().uuid("Selecione um cliente."),
    description: z
      .string()
      .trim()
      .max(300, "A descrição deve ter no máximo 300 caracteres.")
      .optional()
      .or(z.literal("")),
    issueDate: dateSchema,
    dueDate: dateSchema,
    discount: z
      .string()
      .trim()
      .refine(
        (value) =>
          value === "" ||
          parseAmountToCents(value, { allowZero: true }) !== null,
        "Desconto inválido.",
      ),
    items: z.array(invoiceItemSchema).min(1, "Adicione pelo menos um item."),
  })
  .refine((data) => data.dueDate >= data.issueDate, {
    path: ["dueDate"],
    message: "O vencimento não pode ser anterior à emissão.",
  });

export const paymentMethodSchema = z.enum(
  [
    "CASH",
    "BANK_TRANSFER",
    "PIX",
    "CREDIT_CARD",
    "DEBIT_CARD",
    "BOLETO",
    "OTHER",
  ],
  { message: "Selecione a forma de pagamento." },
);

export const registerPaymentSchema = z.object({
  invoiceId: z.string().uuid("Cobrança inválida."),
  amount: z
    .string()
    .trim()
    .min(1, "Informe o valor.")
    .refine((value) => parseAmountToCents(value) !== null, "Valor inválido."),
  paidAt: dateSchema,
  method: paymentMethodSchema,
  financialAccountId: z.string().uuid("Selecione uma conta."),
  reference: z
    .string()
    .trim()
    .max(120, "A referência deve ter no máximo 120 caracteres.")
    .optional()
    .or(z.literal("")),
  idempotencyKey: z
    .string()
    .trim()
    .min(8, "Chave de idempotência inválida.")
    .max(100),
});

export const cancelInvoiceSchema = z.object({
  invoiceId: z.string().uuid("Cobrança inválida."),
});

export const invoiceFilterSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  status: z
    .enum([
      "DRAFT",
      "PENDING",
      "PARTIALLY_PAID",
      "PAID",
      "OVERDUE",
      "CANCELLED",
    ])
    .optional(),
  customerId: z.string().uuid().optional(),
  q: z.string().trim().max(120).optional(),
  from: z.union([z.literal(""), dateSchema]).optional(),
  to: z.union([z.literal(""), dateSchema]).optional(),
});

export type InvoiceFormInput = z.infer<typeof invoiceFormSchema>;
export type RegisterPaymentInput = z.infer<typeof registerPaymentSchema>;
export type InvoiceFilters = z.infer<typeof invoiceFilterSchema>;
