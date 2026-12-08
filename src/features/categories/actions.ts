"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import {
  createCategorySchema,
  toggleCategorySchema,
  updateCategorySchema,
} from "@/features/categories/schemas";
import {
  createCategoryForOrganization,
  toggleCategoryActiveForOrganization,
  updateCategoryForOrganization,
} from "@/features/categories/services";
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

  if (!can(context.membership.role, "categories:manage")) {
    return {
      context: null,
      error: {
        status: "error",
        message: "Seu papel não permite gerenciar categorias.",
      } satisfies ActionState,
    };
  }

  return { context, error: null };
}

export async function createCategoryAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const permission = await ensureCanManage();

  if (!permission.context) {
    return (
      permission.error ?? {
        status: "error",
        message: "Sem permissão.",
      }
    );
  }

  const parsed = createCategorySchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return {
      status: "error",
      message: "Confira os campos destacados.",
      fieldErrors: toFieldErrors(parsed.error),
    };
  }

  try {
    await createCategoryForOrganization({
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

  revalidatePath("/categories");
  revalidatePath("/dashboard");
  redirect("/categories");
}

export async function updateCategoryAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const permission = await ensureCanManage();

  if (!permission.context) {
    return (
      permission.error ?? {
        status: "error",
        message: "Sem permissão.",
      }
    );
  }

  const parsed = updateCategorySchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return {
      status: "error",
      message: "Confira os campos destacados.",
      fieldErrors: toFieldErrors(parsed.error),
    };
  }

  try {
    await updateCategoryForOrganization({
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

  revalidatePath("/categories");
  revalidatePath("/dashboard");
  redirect("/categories");
}

export async function toggleCategoryActiveAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const permission = await ensureCanManage();

  if (!permission.context) {
    return (
      permission.error ?? {
        status: "error",
        message: "Sem permissão.",
      }
    );
  }

  const parsed = toggleCategorySchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return { status: "error", message: "Categoria inválida." };
  }

  try {
    await toggleCategoryActiveForOrganization({
      organizationId: permission.context.organization.id,
      userId: permission.context.user.id,
      categoryId: parsed.data.categoryId,
      isActive: parsed.data.isActive === "true",
    });
  } catch (error) {
    if (error instanceof DomainError) {
      return { status: "error", message: error.message };
    }
    throw error;
  }

  revalidatePath("/categories");
  revalidatePath("/dashboard");

  return {
    status: "success",
    message:
      parsed.data.isActive === "true"
        ? "Categoria reativada."
        : "Categoria arquivada.",
  };
}
