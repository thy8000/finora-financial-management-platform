import { z } from "zod";

import { parseAmountToCents } from "@/lib/money";

const accountTypeSchema = z.enum(
  ["CHECKING", "SAVINGS", "CASH", "INVESTMENT", "OTHER"],
  { message: "Selecione um tipo de conta." },
);

const initialBalanceSchema = z
  .string()
  .trim()
  .min(1, "Informe o saldo inicial.")
  .refine(
    (value) => parseAmountToCents(value, { allowZero: true }) !== null,
    "Saldo inicial inválido.",
  );

export const createAccountSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Informe o nome da conta.")
    .max(80, "O nome deve ter no máximo 80 caracteres."),
  type: accountTypeSchema,
  initialBalance: initialBalanceSchema,
});

export const updateAccountSchema = createAccountSchema.extend({
  accountId: z.string().uuid("Conta inválida."),
});

export const toggleAccountSchema = z.object({
  accountId: z.string().uuid("Conta inválida."),
  isActive: z.enum(["true", "false"]),
});
