"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import {
  cancelInvoiceSchema,
  invoiceFormSchema,
  registerPaymentSchema,
} from "@/features/invoices/schemas";
import {
  cancelInvoiceForOrganization,
  createInvoiceForOrganization,
  registerPaymentForOrganization,
} from "@/features/invoices/services";
import { DomainError } from "@/server/errors";
import { requireActiveOrganization } from "@/server/organizations/active";
import { can } from "@/server/permissions";
import type { ActionState } from "@/types/actions";

function toFieldErrors(error: z.ZodError): Record<string, string[]> {
  const flat = z.flattenError(error);

  return Object.fromEntries(
    Object.entries(flat.fieldErrors).filter(
      (entry): entry is [string, string[]] =>
        Array.isArray(entry[1]) && entry[1].length > 0,
    ),
  );
}

async function ensureCanManage() {
  const context = await requireActiveOrganization();

  if (!can(context.membership.role, "invoices:manage")) {
    return {
      context: null,
      error: {
        status: "error",
        message: "Seu papel não permite gerenciar cobranças.",
      } satisfies ActionState,
    };
  }

  return { context, error: null };
}

function revalidateBillingPaths(customerId?: string) {
  revalidatePath("/invoices");
  revalidatePath("/customers");
  revalidatePath("/dashboard");
  revalidatePath("/accounts");
  revalidatePath("/transactions");

  if (customerId) {
    revalidatePath(`/customers/${customerId}`);
  }
}

export async function createInvoiceAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const permission = await ensureCanManage();

  if (!permission.context) {
    return permission.error ?? { status: "error", message: "Sem permissão." };
  }

  let items: unknown;

  try {
    items = JSON.parse(String(formData.get("items") ?? "[]"));
  } catch {
    return { status: "error", message: "Itens da cobrança inválidos." };
  }

  const parsed = invoiceFormSchema.safeParse({
    ...Object.fromEntries(formData),
    items,
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Confira os campos destacados.",
      fieldErrors: toFieldErrors(parsed.error),
    };
  }

  let invoice: { id: string };

  try {
    invoice = await createInvoiceForOrganization({
      organizationId: permission.context.organization.id,
      userId: permission.context.user.id,
      input: parsed.data,
    });
  } catch (error) {
    if (error instanceof DomainError) {
      return { status: "error", message: error.message };
    }
    throw error;
  }

  revalidateBillingPaths(parsed.data.customerId);
  redirect(`/invoices/${invoice.id}`);
}

export async function registerPaymentAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const permission = await ensureCanManage();

  if (!permission.context) {
    return permission.error ?? { status: "error", message: "Sem permissão." };
  }

  const parsed = registerPaymentSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return {
      status: "error",
      message: "Confira os campos do pagamento.",
      fieldErrors: toFieldErrors(parsed.error),
    };
  }

  try {
    const result = await registerPaymentForOrganization({
      organizationId: permission.context.organization.id,
      userId: permission.context.user.id,
      input: parsed.data,
    });

    revalidatePath(`/invoices/${parsed.data.invoiceId}`);
    revalidateBillingPaths(result.customerId);

    return {
      status: "success",
      message: result.duplicate
        ? "Este pagamento já havia sido registrado."
        : "Pagamento registrado com sucesso.",
    };
  } catch (error) {
    if (error instanceof DomainError) {
      return { status: "error", message: error.message };
    }
    throw error;
  }
}

export async function cancelInvoiceAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const permission = await ensureCanManage();

  if (!permission.context) {
    return permission.error ?? { status: "error", message: "Sem permissão." };
  }

  const parsed = cancelInvoiceSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return { status: "error", message: "Cobrança inválida." };
  }

  try {
    const invoice = await cancelInvoiceForOrganization({
      organizationId: permission.context.organization.id,
      userId: permission.context.user.id,
      invoiceId: parsed.data.invoiceId,
    });

    revalidatePath(`/invoices/${invoice.id}`);
    revalidateBillingPaths(invoice.customerId);

    return { status: "success", message: "Cobrança cancelada." };
  } catch (error) {
    if (error instanceof DomainError) {
      return { status: "error", message: error.message };
    }
    throw error;
  }
}
