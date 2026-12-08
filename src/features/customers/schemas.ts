import { z } from "zod";

import { isValidDocument } from "@/lib/document";

const emptyToUndefined = (value: unknown) =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

const optionalText = (max: number) =>
  z.preprocess(
    emptyToUndefined,
    z.string().trim().max(max, `Use no máximo ${max} caracteres.`).optional(),
  );

const optionalEmail = z.preprocess(
  emptyToUndefined,
  z.email("Informe um e-mail válido.").optional(),
);

const optionalDocument = z.preprocess(
  emptyToUndefined,
  z
    .string()
    .trim()
    .refine(isValidDocument, "Informe um CPF ou CNPJ válido.")
    .optional(),
);

const optionalState = z.preprocess(
  emptyToUndefined,
  z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{2}$/, "Use a sigla do estado com 2 letras.")
    .optional(),
);

const optionalZipCode = z.preprocess(
  emptyToUndefined,
  z
    .string()
    .trim()
    .regex(/^\d{5}-?\d{3}$/, "Informe um CEP válido.")
    .optional(),
);

export const customerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Informe o nome do cliente.")
    .max(120, "O nome deve ter no máximo 120 caracteres."),
  email: optionalEmail,
  phone: optionalText(30),
  document: optionalDocument,
  street: optionalText(120),
  number: optionalText(20),
  complement: optionalText(80),
  district: optionalText(80),
  city: optionalText(80),
  state: optionalState,
  zipCode: optionalZipCode,
  notes: optionalText(1000),
});

export const createCustomerSchema = customerSchema;
export const updateCustomerSchema = customerSchema.extend({
  customerId: z.string().uuid("Cliente inválido."),
});

export const toggleCustomerSchema = z.object({
  customerId: z.string().uuid("Cliente inválido."),
  archived: z.enum(["true", "false"]),
});

export const customerFilterSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  q: z.string().trim().max(120).optional(),
});
