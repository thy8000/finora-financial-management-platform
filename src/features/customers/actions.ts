"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import {
  createCustomerSchema,
  toggleCustomerSchema,
  updateCustomerSchema,
} from "@/features/customers/schemas";
import {
  createCustomerForOrganization,
  toggleCustomerArchivedForOrganization,
  updateCustomerForOrganization,
} from "@/features/customers/services";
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

  if (!can(context.membership.role, "customers:manage")) {
    return {
      context: null,
      error: {
        status: "error",
        message: "Seu papel não permite gerenciar clientes.",
      } satisfies ActionState,
    };
  }

  return { context, error: null };
}

export async function createCustomerAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const permission = await ensureCanManage();

  if (!permission.context) {
    return permission.error ?? { status: "error", message: "Sem permissão." };
  }

  const parsed = createCustomerSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return {
      status: "error",
      message: "Confira os campos destacados.",
      fieldErrors: toFieldErrors(parsed.error),
    };
  }

  try {
    await createCustomerForOrganization({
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

  revalidatePath("/customers");
  revalidatePath("/invoices/new");
  redirect("/customers");
}

export async function updateCustomerAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const permission = await ensureCanManage();

  if (!permission.context) {
    return permission.error ?? { status: "error", message: "Sem permissão." };
  }

  const parsed = updateCustomerSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return {
      status: "error",
      message: "Confira os campos destacados.",
      fieldErrors: toFieldErrors(parsed.error),
    };
  }

  try {
    await updateCustomerForOrganization({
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

  revalidatePath("/customers");
  revalidatePath(`/customers/${parsed.data.customerId}`);
  redirect(`/customers/${parsed.data.customerId}`);
}

export async function toggleCustomerArchivedAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const permission = await ensureCanManage();

  if (!permission.context) {
    return permission.error ?? { status: "error", message: "Sem permissão." };
  }

  const parsed = toggleCustomerSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return { status: "error", message: "Cliente inválido." };
  }

  try {
    await toggleCustomerArchivedForOrganization({
      organizationId: permission.context.organization.id,
      userId: permission.context.user.id,
      customerId: parsed.data.customerId,
      archived: parsed.data.archived === "true",
    });
  } catch (error) {
    if (error instanceof DomainError) {
      return { status: "error", message: error.message };
    }
    throw error;
  }

  revalidatePath("/customers");
  revalidatePath(`/customers/${parsed.data.customerId}`);

  return {
    status: "success",
    message:
      parsed.data.archived === "true"
        ? "Cliente arquivado."
        : "Cliente reativado.",
  };
}
