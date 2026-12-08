import { z } from "zod";

import { parseAmountToCents } from "@/lib/money";

export const transactionTypeSchema = z.enum(["INCOME", "EXPENSE"], {
  message: "Selecione receita ou despesa.",
});

export const transactionStatusSchema = z.enum(["PENDING", "PAID"], {
  message: "Selecione o status.",
});

const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Informe uma data válida.");

const optionalDateSchema = z.union([z.literal(""), dateSchema]);

const amountSchema = z
  .string()
  .trim()
  .min(1, "Informe o valor.")
  .refine(
    (value) => parseAmountToCents(value) !== null,
    "Informe um valor maior que zero, com até 2 casas decimais.",
  );

export const createTransactionSchema = z.object({
  type: transactionTypeSchema,
  description: z
    .string()
    .trim()
    .min(2, "Informe uma descrição.")
    .max(160, "A descrição deve ter no máximo 160 caracteres."),
  amount: amountSchema,
  transactionDate: dateSchema,
  dueDate: optionalDateSchema,
  status: transactionStatusSchema,
  financialAccountId: z.string().uuid("Selecione uma conta."),
  categoryId: z.union([z.literal(""), z.string().uuid()]),
  paidAt: optionalDateSchema,
});

export const updateTransactionSchema = createTransactionSchema.extend({
  transactionId: z.string().uuid("Transação inválida."),
});

export const transactionIdSchema = z.object({
  transactionId: z.string().uuid("Transação inválida."),
});

export const cancelTransactionSchema = transactionIdSchema.extend({
  reason: z
    .string()
    .trim()
    .max(300, "O motivo deve ter no máximo 300 caracteres.")
    .optional(),
});

const optionalFilterDate = z.union([z.literal(""), dateSchema]);

export const transactionFilterSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  type: z.enum(["INCOME", "EXPENSE"]).optional(),
  status: z.enum(["PENDING", "PAID", "CANCELLED", "OVERDUE"]).optional(),
  accountId: z.string().uuid().optional(),
  categoryId: z.string().uuid().optional(),
  from: optionalFilterDate.optional(),
  to: optionalFilterDate.optional(),
  q: z.string().trim().max(100).optional(),
});

export type CreateTransactionInput = z.infer<typeof createTransactionSchema>;
export type UpdateTransactionInput = z.infer<typeof updateTransactionSchema>;
export type TransactionFilters = z.infer<typeof transactionFilterSchema>;
