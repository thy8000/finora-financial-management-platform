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

export const createOrganizationSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Informe o nome da organização.")
    .max(80, "O nome deve ter no máximo 80 caracteres."),
});

export const updateOrganizationSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Informe o nome da organização.")
    .max(80, "O nome deve ter no máximo 80 caracteres."),
  document: optionalDocument,
  email: optionalEmail,
  phone: optionalText(30),
});

export const inviteMemberSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email("Informe um e-mail válido.")),
  role: z.enum(["ADMIN", "MEMBER"], {
    message: "Selecione um papel válido.",
  }),
});

export const updateMemberRoleSchema = z.object({
  membershipId: z.string().uuid("Membro inválido."),
  role: z.enum(["ADMIN", "MEMBER"], {
    message: "Selecione um papel válido.",
  }),
});

export const removeMemberSchema = z.object({
  membershipId: z.string().uuid("Membro inválido."),
});

export const transferOwnershipSchema = z.object({
  membershipId: z.string().uuid("Membro inválido."),
});

export const invitationActionSchema = z.object({
  invitationId: z.string().uuid("Convite inválido."),
});

export const archiveOrganizationSchema = z.object({
  confirmName: z.string().trim().min(1, "Digite o nome da organização."),
});

export const acceptInvitationSchema = z.object({
  token: z.string().min(20, "Convite inválido."),
});
