import { notFound, redirect } from "next/navigation";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { CategoryForm } from "@/features/categories/components/category-form";
import { prisma } from "@/lib/prisma";
import { requireActiveOrganization } from "@/server/organizations/active";
import { can } from "@/server/permissions";

type EditCategoryPageProps = {
  params: Promise<{ id: string }>;
};

export default async function EditCategoryPage({
  params,
}: EditCategoryPageProps) {
  const { id } = await params;
  const { organization, membership } = await requireActiveOrganization();

  if (!can(membership.role, "categories:manage")) {
    redirect("/categories");
  }

  const category = await prisma.category.findFirst({
    where: { id, organizationId: organization.id },
    select: {
      id: true,
      name: true,
      type: true,
      color: true,
      _count: { select: { transactions: true } },
    },
  });

  if (!category) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <p className="text-sm text-muted-foreground">Categorias</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">
          Editar categoria
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Categorias com transações não podem mudar de tipo.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{category.name}</CardTitle>
          <CardDescription>
            {category._count.transactions} transações usam esta categoria.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <CategoryForm
            mode="edit"
            category={{
              id: category.id,
              name: category.name,
              type: category.type,
              color: category.color,
            }}
            hasTransactions={category._count.transactions > 0}
          />
        </CardContent>
      </Card>
    </div>
  );
}
