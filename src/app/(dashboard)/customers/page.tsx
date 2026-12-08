import Link from "next/link";
import { Plus, Search, UserRound } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { CustomerArchiveButton } from "@/features/customers/components/customer-archive-button";
import { customerFilterSchema } from "@/features/customers/schemas";
import { getCustomersWithTotals } from "@/features/customers/services";
import { Pagination } from "@/features/transactions/components/pagination";
import { formatCurrency } from "@/lib/format";
import { normalizeSearchParams } from "@/lib/search-params";
import { cn } from "@/lib/utils";
import { requireActiveOrganization } from "@/server/organizations/active";

type CustomersPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function CustomersPage({
  searchParams,
}: CustomersPageProps) {
  const { organization } = await requireActiveOrganization();
  const normalized = normalizeSearchParams(await searchParams);
  const parsed = customerFilterSchema.safeParse(normalized);
  const filters = parsed.success ? parsed.data : customerFilterSchema.parse({});
  const { items, page, total, totalPages } = await getCustomersWithTotals({
    organizationId: organization.id,
    page: filters.page,
    q: filters.q,
  });

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-muted-foreground">Comercial</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">
            Clientes
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Contatos, faturamento e histórico financeiro de cada cliente.
          </p>
        </div>

        <Link
          href="/customers/new"
          className={cn(buttonVariants({ size: "lg" }), "h-10 gap-2")}
        >
          <Plus className="size-4" aria-hidden="true" />
          Novo cliente
        </Link>
      </div>

      <form
        method="get"
        className="flex flex-col gap-2 rounded-xl border border-border/70 bg-card p-4 sm:flex-row sm:items-end"
      >
        <div className="flex-1 space-y-1">
          <label
            htmlFor="customer-q"
            className="text-xs font-medium text-muted-foreground"
          >
            Buscar cliente
          </label>
          <input
            id="customer-q"
            name="q"
            defaultValue={normalized.q}
            placeholder="Nome, e-mail ou documento"
            className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
          />
        </div>
        <button
          type="submit"
          className={cn(buttonVariants({ size: "sm" }), "h-8 gap-2")}
        >
          <Search className="size-3.5" aria-hidden="true" />
          Buscar
        </button>
        <Link
          href="/customers"
          className={cn(
            buttonVariants({ variant: "ghost", size: "sm" }),
            "h-8",
          )}
        >
          Limpar
        </Link>
      </form>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <UserRound className="size-4 text-primary" aria-hidden="true" />
            Clientes ({total})
          </CardTitle>
          <CardDescription>
            Totais consideram cobranças não canceladas.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {items.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border p-6">
              <p className="text-sm text-muted-foreground">
                Nenhum cliente encontrado.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-border/60">
              {items.map((customer) => (
                <li
                  key={customer.id}
                  className={cn(
                    "flex flex-col gap-3 py-4 first:pt-0 last:pb-0 lg:flex-row lg:items-center lg:justify-between",
                    customer.archivedAt && "opacity-60",
                  )}
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/customers/${customer.id}`}
                        className="truncate text-sm font-medium underline-offset-4 hover:underline"
                      >
                        {customer.name}
                      </Link>
                      {customer.archivedAt ? (
                        <span className="rounded-full border border-border bg-muted px-2 py-0.5 text-[10px] text-muted-foreground">
                          Arquivado
                        </span>
                      ) : null}
                    </div>
                    <p className="truncate text-xs text-muted-foreground">
                      {[customer.email, customer.phone, customer.document]
                        .filter(Boolean)
                        .join(" · ") || "Sem contato cadastrado"}
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-4 text-right text-xs sm:min-w-80">
                    <div>
                      <p className="text-muted-foreground">Faturado</p>
                      <p className="font-medium">
                        {formatCurrency(customer.totalBilled)}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Recebido</p>
                      <p className="font-medium text-primary">
                        {formatCurrency(customer.totalReceived)}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Pendente</p>
                      <p className="font-medium">
                        {formatCurrency(customer.pending)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/customers/${customer.id}`}
                      className={cn(
                        buttonVariants({ variant: "ghost", size: "sm" }),
                      )}
                    >
                      Ver
                    </Link>
                    <Link
                      href={`/customers/${customer.id}/edit`}
                      className={cn(
                        buttonVariants({ variant: "ghost", size: "sm" }),
                      )}
                    >
                      Editar
                    </Link>
                    <CustomerArchiveButton
                      customerId={customer.id}
                      customerName={customer.name}
                      archived={Boolean(customer.archivedAt)}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Pagination
        page={page}
        totalPages={totalPages}
        searchParams={normalized}
        basePath="/customers"
      />
    </div>
  );
}
