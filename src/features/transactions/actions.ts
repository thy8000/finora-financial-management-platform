"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import {
  cancelTransactionSchema,
  createTransactionSchema,
  transactionIdSchema,
  updateTransactionSchema,
} from "@/features/transactions/schemas";
import {
  cancelTransactionForOrganization,
  createTransactionForOrganization,
  markTransactionPaidForOrganization,
  updateTransactionForOrganization,
} from "@/features/transactions/services";
import { DomainError } from "@/server/errors";
import { requireActiveOrganization } from "@/server/organizations/active";
import { can, type Permission } from "@/server/permissions";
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

function revalidateFinancialPaths(transactionId?: string) {
  revalidatePath("/transactions");
  if (transactionId) {
    revalidatePath(`/transactions/${transactionId}`);
  }
  revalidatePath("/accounts");
  revalidatePath("/dashboard");
}

async function ensurePermission(permission: Permission) {
  const context = await requireActiveOrganization();

  if (!can(context.membership.role, permission)) {
    return {
      context: null,
      error: {
        status: "error",
        message: "Seu papel não permite esta operação.",
      } satisfies ActionState,
    };
  }

  return { context, error: null };
}

export async function createTransactionAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const permission = await ensurePermission("transactions:create");

  if (!permission.context) {
    return permission.error ?? { status: "error", message: "Sem permissão." };
  }

  const parsed = createTransactionSchema.safeParse(
    Object.fromEntries(formData),
  );

  if (!parsed.success) {
    return {
      status: "error",
      message: "Confira os campos destacados.",
      fieldErrors: toFieldErrors(parsed.error),
    };
  }

  try {
    await createTransactionForOrganization({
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

  revalidateFinancialPaths();
  redirect("/transactions");
}

export async function updateTransactionAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const permission = await ensurePermission("transactions:update");

  if (!permission.context) {
    return permission.error ?? { status: "error", message: "Sem permissão." };
  }

  const parsed = updateTransactionSchema.safeParse(
    Object.fromEntries(formData),
  );

  if (!parsed.success) {
    return {
      status: "error",
      message: "Confira os campos destacados.",
      fieldErrors: toFieldErrors(parsed.error),
    };
  }

  try {
    await updateTransactionForOrganization({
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

  revalidateFinancialPaths(parsed.data.transactionId);
  redirect(`/transactions/${parsed.data.transactionId}`);
}

export async function markTransactionPaidAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const permission = await ensurePermission("transactions:update");

  if (!permission.context) {
    return permission.error ?? { status: "error", message: "Sem permissão." };
  }

  const parsed = transactionIdSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return { status: "error", message: "Transação inválida." };
  }

  try {
    await markTransactionPaidForOrganization({
      organizationId: permission.context.organization.id,
      userId: permission.context.user.id,
      transactionId: parsed.data.transactionId,
    });
  } catch (error) {
    if (error instanceof DomainError) {
      return { status: "error", message: error.message };
    }
    throw error;
  }

  revalidateFinancialPaths(parsed.data.transactionId);

  return { status: "success", message: "Transação marcada como paga." };
}

export async function cancelTransactionAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const permission = await ensurePermission("transactions:cancel");

  if (!permission.context) {
    return permission.error ?? { status: "error", message: "Sem permissão." };
  }

  const parsed = cancelTransactionSchema.safeParse(
    Object.fromEntries(formData),
  );

  if (!parsed.success) {
    return { status: "error", message: "Transação inválida." };
  }

  try {
    await cancelTransactionForOrganization({
      organizationId: permission.context.organization.id,
      userId: permission.context.user.id,
      transactionId: parsed.data.transactionId,
      reason: parsed.data.reason,
    });
  } catch (error) {
    if (error instanceof DomainError) {
      return { status: "error", message: error.message };
    }
    throw error;
  }

  revalidateFinancialPaths(parsed.data.transactionId);

  return { status: "success", message: "Transação cancelada." };
}
