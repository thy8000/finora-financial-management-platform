import Link from "next/link";
import { ArrowRight, Plus, Tags } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { CategoryActiveButton } from "@/features/categories/components/category-active-button";
import { getCategoriesWithCounts } from "@/features/categories/services";
import { cn } from "@/lib/utils";
import { requireActiveOrganization } from "@/server/organizations/active";
import { can } from "@/server/permissions";

export default async function CategoriesPage() {
  const { organization, membership } = await requireActiveOrganization();
  const categories = await getCategoriesWithCounts(organization.id);
  const canManage = can(membership.role, "categories:manage");

  const income = categories.filter((category) => category.type === "INCOME");
  const expense = categories.filter((category) => category.type === "EXPENSE");

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-muted-foreground">Financeiro</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">
            Categorias
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Separe receitas e despesas para relatórios consistentes.
          </p>
        </div>

        {canManage ? (
          <Link
            href="/categories/new"
            className={cn(buttonVariants({ size: "lg" }), "h-10 gap-2")}
          >
            <Plus className="size-4" aria-hidden="true" />
            Nova categoria
          </Link>
        ) : null}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Tags className="size-4 text-primary" aria-hidden="true" />
            Categorias da organização
          </CardTitle>
          <CardDescription>
            {categories.length} categorias cadastradas. Categorias arquivadas
            não aparecem em novos lançamentos.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {categories.length === 0 ? (
            <div className="flex flex-col items-start gap-3 rounded-xl border border-dashed border-border p-6">
              <p className="text-sm text-muted-foreground">
                Nenhuma categoria cadastrada ainda.
              </p>
              {canManage ? (
                <Link
                  href="/categories/new"
                  className={cn(
                    buttonVariants({ variant: "outline", size: "sm" }),
                    "gap-2",
                  )}
                >
                  Criar primeira categoria
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              ) : null}
            </div>
          ) : (
            <>
              {[
                { label: "Receitas", items: income },
                { label: "Despesas", items: expense },
              ].map((group) => (
                <div key={group.label}>
                  <p className="mb-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                    {group.label}
                  </p>
                  {group.items.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      Nenhuma categoria de {group.label.toLowerCase()}.
                    </p>
                  ) : (
                    <ul className="divide-y divide-border/60">
                      {group.items.map((category) => (
                        <li
                          key={category.id}
                          className={cn(
                            "flex flex-col gap-3 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between",
                            !category.isActive && "opacity-60",
                          )}
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span
                              className="size-3 shrink-0 rounded-full border border-black/10"
                              style={{
                                backgroundColor: category.color ?? "#94a3b8",
                              }}
                            />
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium">
                                {category.name}
                                {!category.isActive ? (
                                  <span className="ml-2 text-[10px] font-normal text-muted-foreground">
                                    arquivada
                                  </span>
                                ) : null}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {category._count.transactions}{" "}
                                {category._count.transactions === 1
                                  ? "transação"
                                  : "transações"}
                              </p>
                            </div>
                          </div>

                          {canManage ? (
                            <div className="flex items-center gap-2">
                              <Link
                                href={`/categories/${category.id}/edit`}
                                className={cn(
                                  buttonVariants({
                                    variant: "ghost",
                                    size: "sm",
                                  }),
                                )}
                              >
                                Editar
                              </Link>
                              <CategoryActiveButton
                                categoryId={category.id}
                                isActive={category.isActive}
                                categoryName={category.name}
                              />
                            </div>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
