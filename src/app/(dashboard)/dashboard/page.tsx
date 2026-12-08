import Link from "next/link";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Receipt,
  UserRound,
  Wallet,
} from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { VerifyEmailBanner } from "@/features/auth/components/verify-email-banner";
import {
  CustomerRevenueChart,
  ExpenseCategoryChart,
  IncomeExpenseChart,
  MonthlyEvolutionChart,
} from "@/features/dashboard/components/charts";
import { PeriodFilter } from "@/features/dashboard/components/period-filter";
import { resolvePeriod } from "@/features/dashboard/period";
import { getDashboardData } from "@/features/dashboard/services";
import { TransactionStatusBadge } from "@/features/transactions/components/transaction-status-badge";
import { formatCivilDate } from "@/lib/date";
import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";
import { requireActiveOrganization } from "@/server/organizations/active";

type DashboardPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function firstValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function DashboardPage({
  searchParams,
}: DashboardPageProps) {
  const { user, organization } = await requireActiveOrganization();
  const params = await searchParams;
  const period = resolvePeriod({
    range: firstValue(params.range),
    from: firstValue(params.from),
    to: firstValue(params.to),
  });
  const data = await getDashboardData(organization.id, period);
  const firstName = user.name?.split(" ")[0] ?? "por aqui";

  const cards = [
    {
      label: "Saldo atual",
      value: data.cards.balance,
      description: "Todas as contas ativas",
      icon: Wallet,
      tone: "text-foreground",
    },
    {
      label: "Receitas realizadas",
      value: data.cards.realizedIncome,
      description: "Pagas no período",
      icon: ArrowUpRight,
      tone: "text-primary",
    },
    {
      label: "Despesas realizadas",
      value: data.cards.realizedExpense,
      description: "Pagas no período",
      icon: ArrowDownRight,
      tone: "text-destructive",
    },
    {
      label: "Resultado realizado",
      value: data.cards.realizedResult,
      description: "Receitas − despesas pagas",
      icon: Receipt,
      tone: data.cards.realizedResult.startsWith("-")
        ? "text-destructive"
        : "text-foreground",
    },
    {
      label: "Contas a pagar",
      value: data.cards.payable,
      description: "Transações pendentes na organização",
      icon: CalendarDays,
      tone: "text-amber-700 dark:text-amber-400",
    },
    {
      label: "Contas a receber",
      value: data.cards.receivable,
      description: "Transações pendentes + cobranças em aberto",
      icon: UserRound,
      tone: "text-primary",
    },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-muted-foreground">Visão geral</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">
            Olá, {firstName}.
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Indicadores de {organization.name} · {period.label}.
          </p>
        </div>

        <Link
          href={`/reports?range=${period.range}&from=${period.from}&to=${period.to}`}
          className={cn(
            buttonVariants({ variant: "outline", size: "lg" }),
            "h-10 gap-2",
          )}
        >
          Ver relatório completo
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>

      {!user.isEmailVerified && user.email ? (
        <VerifyEmailBanner email={user.email} />
      ) : null}

      <PeriodFilter range={period.range} from={period.from} to={period.to} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => (
          <Card key={card.label}>
            <CardHeader>
              <div className="flex items-center justify-between gap-3">
                <CardDescription>{card.label}</CardDescription>
                <card.icon
                  className="size-4 text-muted-foreground"
                  aria-hidden="true"
                />
              </div>
              <CardTitle className={cn("text-xl", card.tone)}>
                {formatCurrency(card.value)}
              </CardTitle>
              <p className="text-xs text-muted-foreground">
                {card.description}
              </p>
            </CardHeader>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Receitas vs. despesas</CardTitle>
            <CardDescription>
              Valores realizados (pagos) agrupados por mês no período.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <IncomeExpenseChart data={data.monthly} />
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Evolução do resultado</CardTitle>
            <CardDescription>
              Resultado mensal e acumulado realizado no período.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <MonthlyEvolutionChart data={data.monthly} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Despesas por categoria</CardTitle>
            <CardDescription>
              Somente despesas pagas no período.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ExpenseCategoryChart data={data.expensesByCategory} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Receitas por cliente</CardTitle>
            <CardDescription>
              Somente receitas pagas no período.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <CustomerRevenueChart data={data.revenueByCustomer} />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Últimas transações</CardTitle>
            <CardDescription>
              Lançamentos mais recentes da organização.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {data.latestTransactions.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Nenhuma transação registrada.
              </p>
            ) : (
              <ul className="divide-y divide-border/60">
                {data.latestTransactions.map((transaction) => (
                  <li
                    key={transaction.id}
                    className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <Link
                        href={`/transactions/${transaction.id}`}
                        className="truncate text-sm font-medium underline-offset-4 hover:underline"
                      >
                        {transaction.description}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        {formatCivilDate(transaction.date)} ·{" "}
                        {transaction.account}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span
                        className={cn(
                          "text-sm font-semibold",
                          transaction.type === "INCOME"
                            ? "text-primary"
                            : "text-destructive",
                        )}
                      >
                        {transaction.type === "INCOME" ? "+" : "−"}{" "}
                        {formatCurrency(transaction.amount)}
                      </span>
                      <TransactionStatusBadge
                        status={transaction.status}
                        overdue={transaction.overdue}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <CalendarDays
                className="size-4 text-primary"
                aria-hidden="true"
              />
              Próximos vencimentos
            </CardTitle>
            <CardDescription>
              Contas pendentes com vencimento nos próximos 7 dias.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {data.upcomingTransactions.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Nenhum vencimento próximo.
              </p>
            ) : (
              <ul className="divide-y divide-border/60">
                {data.upcomingTransactions.map((transaction) => (
                  <li
                    key={transaction.id}
                    className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <Link
                        href={`/transactions/${transaction.id}`}
                        className="truncate text-sm font-medium underline-offset-4 hover:underline"
                      >
                        {transaction.description}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        Vence{" "}
                        {transaction.dueDate
                          ? formatCivilDate(transaction.dueDate)
                          : "—"}{" "}
                        · {transaction.account}
                      </p>
                    </div>
                    <span
                      className={cn(
                        "text-sm font-semibold",
                        transaction.type === "INCOME"
                          ? "text-primary"
                          : "text-destructive",
                      )}
                    >
                      {formatCurrency(transaction.amount)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <AlertTriangle
                className="size-4 text-destructive"
                aria-hidden="true"
              />
              Transações atrasadas
            </CardTitle>
            <CardDescription>
              Pendências com vencimento anterior a hoje.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {data.overdueTransactions.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Nenhuma transação atrasada.
              </p>
            ) : (
              <ul className="divide-y divide-border/60">
                {data.overdueTransactions.map((transaction) => (
                  <li
                    key={transaction.id}
                    className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <Link
                        href={`/transactions/${transaction.id}`}
                        className="truncate text-sm font-medium underline-offset-4 hover:underline"
                      >
                        {transaction.description}
                      </Link>
                      <p className="text-xs text-destructive">
                        Venceu{" "}
                        {transaction.dueDate
                          ? formatCivilDate(transaction.dueDate)
                          : "—"}
                      </p>
                    </div>
                    <span className="text-sm font-semibold text-destructive">
                      {formatCurrency(transaction.amount)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <AlertTriangle
                className="size-4 text-destructive"
                aria-hidden="true"
              />
              Cobranças atrasadas
            </CardTitle>
            <CardDescription>
              Cobranças pendentes ou parciais com vencimento passado.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {data.overdueInvoices.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Nenhuma cobrança atrasada.
              </p>
            ) : (
              <ul className="divide-y divide-border/60">
                {data.overdueInvoices.map((invoice) => (
                  <li
                    key={invoice.id}
                    className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <Link
                        href={`/invoices/${invoice.id}`}
                        className="truncate text-sm font-medium underline-offset-4 hover:underline"
                      >
                        {invoice.number} · {invoice.customer}
                      </Link>
                      <p className="text-xs text-destructive">
                        Venceu {formatCivilDate(invoice.dueDate)}
                      </p>
                    </div>
                    <span className="text-sm font-semibold text-destructive">
                      {formatCurrency(invoice.remaining)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
