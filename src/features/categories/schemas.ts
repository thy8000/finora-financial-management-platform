import { z } from "zod";

const categoryTypeSchema = z.enum(["INCOME", "EXPENSE"], {
  message: "Selecione receita ou despesa.",
});

const colorSchema = z
  .string()
  .trim()
  .regex(/^#[0-9a-fA-F]{6}$/, "Informe uma cor no formato #RRGGBB.");

export const createCategorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Informe o nome da categoria.")
    .max(60, "O nome deve ter no máximo 60 caracteres."),
  type: categoryTypeSchema,
  color: colorSchema,
});

export const updateCategorySchema = createCategorySchema.extend({
  categoryId: z.string().uuid("Categoria inválida."),
});

export const toggleCategorySchema = z.object({
  categoryId: z.string().uuid("Categoria inválida."),
  isActive: z.enum(["true", "false"]),
});
