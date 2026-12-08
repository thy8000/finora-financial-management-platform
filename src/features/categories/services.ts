import type { z } from "zod";

import type {
  createCategorySchema,
  updateCategorySchema,
} from "@/features/categories/schemas";
import { prisma } from "@/lib/prisma";
import { DomainError } from "@/server/errors";

type CreateCategoryInput = z.infer<typeof createCategorySchema>;
type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;

export async function getCategoriesWithCounts(organizationId: string) {
  return prisma.category.findMany({
    where: { organizationId },
    include: {
      _count: { select: { transactions: true } },
    },
    orderBy: [{ type: "asc" }, { name: "asc" }],
  });
}

export async function createCategoryForOrganization({
  organizationId,
  userId,
  input,
}: {
  organizationId: string;
  userId: string;
  input: CreateCategoryInput;
}) {
  const existing = await prisma.category.findFirst({
    where: {
      organizationId,
      name: input.name,
      type: input.type,
    },
    select: { id: true },
  });

  if (existing) {
    throw new DomainError(
      "Já existe uma categoria com este nome e tipo.",
      "DUPLICATE_CATEGORY",
    );
  }

  return prisma.$transaction(async (transaction) => {
    const category = await transaction.category.create({
      data: {
        organizationId,
        name: input.name,
        type: input.type,
        color: input.color,
      },
    });

    await transaction.auditLog.create({
      data: {
        organizationId,
        userId,
        action: "category.create",
        entity: "Category",
        entityId: category.id,
        metadata: {
          name: category.name,
          type: category.type,
          color: category.color,
        },
      },
    });

    return category;
  });
}

export async function updateCategoryForOrganization({
  organizationId,
  userId,
  input,
}: {
  organizationId: string;
  userId: string;
  input: UpdateCategoryInput;
}) {
  const category = await prisma.category.findFirst({
    where: { id: input.categoryId, organizationId },
    select: {
      id: true,
      name: true,
      type: true,
      color: true,
      _count: { select: { transactions: true } },
    },
  });

  if (!category) {
    throw new DomainError("Categoria não encontrada.", "NOT_FOUND");
  }

  if (category.type !== input.type && category._count.transactions > 0) {
    throw new DomainError(
      "Não é possível alterar o tipo de uma categoria com transações.",
      "CATEGORY_HAS_TRANSACTIONS",
    );
  }

  const duplicate = await prisma.category.findFirst({
    where: {
      organizationId,
      name: input.name,
      type: input.type,
      NOT: { id: category.id },
    },
    select: { id: true },
  });

  if (duplicate) {
    throw new DomainError(
      "Já existe uma categoria com este nome e tipo.",
      "DUPLICATE_CATEGORY",
    );
  }

  return prisma.$transaction(async (transaction) => {
    const updated = await transaction.category.update({
      where: { id: category.id },
      data: {
        name: input.name,
        type: input.type,
        color: input.color,
      },
    });

    await transaction.auditLog.create({
      data: {
        organizationId,
        userId,
        action: "category.update",
        entity: "Category",
        entityId: updated.id,
        metadata: {
          previousName: category.name,
          name: updated.name,
          previousType: category.type,
          type: updated.type,
          color: updated.color,
        },
      },
    });

    return updated;
  });
}

export async function toggleCategoryActiveForOrganization({
  organizationId,
  userId,
  categoryId,
  isActive,
}: {
  organizationId: string;
  userId: string;
  categoryId: string;
  isActive: boolean;
}) {
  const category = await prisma.category.findFirst({
    where: { id: categoryId, organizationId },
    select: { id: true, name: true },
  });

  if (!category) {
    throw new DomainError("Categoria não encontrada.", "NOT_FOUND");
  }

  return prisma.$transaction(async (transaction) => {
    const updated = await transaction.category.update({
      where: { id: category.id },
      data: {
        isActive,
        archivedAt: isActive ? null : new Date(),
      },
    });

    await transaction.auditLog.create({
      data: {
        organizationId,
        userId,
        action: isActive ? "category.reactivate" : "category.archive",
        entity: "Category",
        entityId: updated.id,
        metadata: { name: updated.name, type: updated.type },
      },
    });

    return updated;
  });
}
