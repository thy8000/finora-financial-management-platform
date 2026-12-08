"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import {
  createAccountSchema,
  toggleAccountSchema,
  updateAccountSchema,
} from "@/features/accounts/schemas";
import {
  createAccountForOrganization,
  toggleAccountActiveForOrganization,
  updateAccountForOrganization,
} from "@/features/accounts/services";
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

  if (!can(context.membership.role, "accounts:manage")) {
    return {
      context: null,
      error: {
        status: "error",
        message: "Seu papel não permite gerenciar contas.",
      } satisfies ActionState,
    };
  }

  return { context, error: null };
}

export async function createAccountAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const permission = await ensureCanManage();

  if (!permission.context) {
    return permission.error;
  }

  const parsed = createAccountSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return {
      status: "error",
      message: "Confira os campos destacados.",
      fieldErrors: toFieldErrors(parsed.error),
    };
  }

  try {
    await createAccountForOrganization({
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

  revalidatePath("/accounts");
  revalidatePath("/dashboard");
  redirect("/accounts");
}

export async function updateAccountAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const permission = await ensureCanManage();

  if (!permission.context) {
    return permission.error;
  }

  const parsed = updateAccountSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return {
      status: "error",
      message: "Confira os campos destacados.",
      fieldErrors: toFieldErrors(parsed.error),
    };
  }

  try {
    await updateAccountForOrganization({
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

  revalidatePath("/accounts");
  revalidatePath("/dashboard");
  redirect("/accounts");
}

export async function toggleAccountActiveAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const permission = await ensureCanManage();

  if (!permission.context) {
    return permission.error;
  }

  const parsed = toggleAccountSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return { status: "error", message: "Conta inválida." };
  }

  try {
    await toggleAccountActiveForOrganization({
      organizationId: permission.context.organization.id,
      userId: permission.context.user.id,
      accountId: parsed.data.accountId,
      isActive: parsed.data.isActive === "true",
    });
  } catch (error) {
    if (error instanceof DomainError) {
      return { status: "error", message: error.message };
    }
    throw error;
  }

  revalidatePath("/accounts");
  revalidatePath("/dashboard");

  return {
    status: "success",
    message:
      parsed.data.isActive === "true" ? "Conta reativada." : "Conta arquivada.",
  };
}
