import Link from "next/link";
import { ArrowRight, Plus, Receipt } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Pagination } from "@/features/transactions/components/pagination";
import { TransactionCancelButton } from "@/features/transactions/components/transaction-cancel-button";
import { TransactionFilters } from "@/features/transactions/components/transaction-filters";
import { TransactionPayButton } from "@/features/transactions/components/transaction-pay-button";
import { TransactionStatusBadge } from "@/features/transactions/components/transaction-status-badge";
import {
  buildTransactionWhere,
  getTransactionFilterOptions,
  listTransactionsForOrganization,
} from "@/features/transactions/queries";
import { transactionFilterSchema } from "@/features/transactions/schemas";
import { getTransactionSummary } from "@/features/transactions/services";
import { formatCivilDate, isOverdue } from "@/lib/date";
import { formatCurrency } from "@/lib/format";
import { normalizeSearchParams } from "@/lib/search-params";
import { cn } from "@/lib/utils";
import { requireActiveOrganization } from "@/server/organizations/active";
import { can } from "@/server/permissions";

type TransactionsPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function TransactionsPage({
  searchParams,
}: TransactionsPageProps) {
  const { organization, membership } = await requireActiveOrganization();
  const normalized = normalizeSearchParams(await searchParams);
  const parsedFilters = transactionFilterSchema.safeParse(normalized);
  const filters = parsedFilters.success
    ? parsedFilters.data
    : transactionFilterSchema.parse({});

  const where = buildTransactionWhere(organization.id, filters);

  const [{ items, page, total, totalPages }, options, summary] =
    await Promise.all([
      listTransactionsForOrganization({
        organizationId: organization.id,
        filters,
      }),
      getTransactionFilterOptions(organization.id),
      getTransactionSummary(organization.id, where),
    ]);

  const canUpdate = can(membership.role, "transactions:update");
  const canCancel = can(membership.role, "transactions:cancel");

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-muted-foreground">Financeiro</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">
            Transações
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Receitas e despesas realizadas e previstas da organização.
          </p>
        </div>

        <Link
          href="/transactions/new"
          className={cn(buttonVariants({ size: "lg" }), "h-10 gap-2")}
        >
          <Plus className="size-4" aria-hidden="true" />
          Nova transação
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader>
            <CardDescription>Receitas realizadas</CardDescription>
            <CardTitle className="text-xl">
              {formatCurrency(summary.realizedIncome)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Despesas realizadas</CardDescription>
            <CardTitle className="text-xl">
              {formatCurrency(summary.realizedExpense)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Resultado realizado</CardDescription>
            <CardTitle
              className={cn(
                "text-xl",
                summary.realizedResult.startsWith("-") && "text-destructive",
              )}
            >
              {formatCurrency(summary.realizedResult)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Previsto (pendentes)</CardDescription>
            <CardTitle className="text-xl">
              {formatCurrency(summary.pendingResult)}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <TransactionFilters
        filters={{
          q: normalized.q,
          from: normalized.from,
          to: normalized.to,
          type: normalized.type,
          status: normalized.status,
          accountId: normalized.accountId,
          categoryId: normalized.categoryId,
        }}
        accounts={options.accounts}
        categories={options.categories}
      />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Receipt className="size-4 text-primary" aria-hidden="true" />
            Lançamentos ({total})
          </CardTitle>
          <CardDescription>
            Filtre por período, tipo, status, conta ou categoria.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {items.length === 0 ? (
            <div className="flex flex-col items-start gap-3 rounded-xl border border-dashed border-border p-6">
              <p className="text-sm text-muted-foreground">
                Nenhuma transação encontrada com os filtros atuais.
              </p>
              <Link
                href="/transactions"
                className={cn(
                  buttonVariants({ variant: "outline", size: "sm" }),
                  "gap-2",
                )}
              >
                Limpar filtros
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-border/60">
              {items.map((transaction) => {
                const overdue = isOverdue(
                  transaction.status,
                  transaction.dueDate,
                );
                const isIncome = transaction.type === "INCOME";

                return (
                  <li
                    key={transaction.id}
                    className={cn(
                      "flex flex-col gap-3 py-4 first:pt-0 last:pb-0",
                      transaction.status === "CANCELLED" && "opacity-60",
                    )}
                  >
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/transactions/${transaction.id}`}
                            className="truncate text-sm font-medium underline-offset-4 hover:underline"
                          >
                            {transaction.description}
                          </Link>
                          <TransactionStatusBadge
                            status={transaction.status}
                            overdue={overdue}
                          />
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {formatCivilDate(transaction.transactionDate)} ·{" "}
                          {transaction.financialAccount.name}
                          {transaction.category
                            ? ` · ${transaction.category.name}`
                            : ""}
                          {transaction.dueDate
                            ? ` · vence ${formatCivilDate(transaction.dueDate)}`
                            : ""}
                        </p>
                      </div>

                      <p
                        className={cn(
                          "shrink-0 text-sm font-semibold",
                          isIncome ? "text-primary" : "text-destructive",
                        )}
                      >
                        {isIncome ? "+" : "−"}{" "}
                        {formatCurrency(transaction.amount.toString())}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {canUpdate && transaction.status === "PENDING" ? (
                        <TransactionPayButton transactionId={transaction.id} />
                      ) : null}
                      {canUpdate && transaction.status !== "CANCELLED" ? (
                        <Link
                          href={`/transactions/${transaction.id}/edit`}
                          className={cn(
                            buttonVariants({ variant: "ghost", size: "sm" }),
                          )}
                        >
                          Editar
                        </Link>
                      ) : null}
                      {canCancel && transaction.status !== "CANCELLED" ? (
                        <TransactionCancelButton
                          transactionId={transaction.id}
                        />
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>

      <Pagination
        page={page}
        totalPages={totalPages}
        searchParams={normalized}
      />
    </div>
  );
}
