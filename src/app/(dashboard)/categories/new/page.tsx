import { redirect } from "next/navigation";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { CategoryForm } from "@/features/categories/components/category-form";
import { requireActiveOrganization } from "@/server/organizations/active";
import { can } from "@/server/permissions";

export default async function NewCategoryPage() {
  const { membership } = await requireActiveOrganization();

  if (!can(membership.role, "categories:manage")) {
    redirect("/categories");
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <p className="text-sm text-muted-foreground">Categorias</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">
          Nova categoria
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Categorias ajudam a entender para onde o dinheiro está indo.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Dados da categoria</CardTitle>
          <CardDescription>
            O tipo define se ela pode ser usada em receitas ou despesas.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <CategoryForm mode="create" />
        </CardContent>
      </Card>
    </div>
  );
}
