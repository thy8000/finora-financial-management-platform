import { Download, FileText, Printer } from "lucide-react";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  CustomerRevenueChart,
  ExpenseCategoryChart,
  IncomeExpenseChart,
  MonthlyEvolutionChart,
} from "@/features/dashboard/components/charts";
import { PeriodFilter } from "@/features/dashboard/components/period-filter";
import { resolvePeriod } from "@/features/dashboard/period";
import { getDashboardData } from "@/features/dashboard/services";
import { AdvancedReportsUpgrade } from "@/features/reports/components/advanced-reports-upgrade";
import { getOrganizationPlan } from "@/features/subscriptions/services";
import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";
import { requireActiveOrganization } from "@/server/organizations/active";

type ReportsPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function firstValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function ReportsPage({ searchParams }: ReportsPageProps) {
  const { organization } = await requireActiveOrganization();
  const params = await searchParams;
  const period = resolvePeriod({
    range: firstValue(params.range),
    from: firstValue(params.from),
    to: firstValue(params.to),
  });
  const data = await getDashboardData(organization.id, period);
  const planInfo = await getOrganizationPlan(organization.id);
  const isPro = planInfo.plan === "PRO";

  const totalExpenses = data.expensesByCategory.reduce(
    (total, category) => total + category.value,
    0,
  );
  const totalRevenue = data.revenueByCustomer.reduce(
    (total, customer) => total + customer.value,
    0,
  );

  const exportQuery = `from=${period.from}&to=${period.to}`;
  const printQuery = `range=${period.range}&from=${period.from}&to=${period.to}`;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-muted-foreground">Análise</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">
            Relatórios
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {organization.name} · {period.label}.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <a
            href={`/api/reports/export?${exportQuery}`}
            className={cn(
              buttonVariants({ variant: "outline", size: "lg" }),
              "h-10 gap-2",
            )}
          >
            <Download className="size-4" aria-hidden="true" />
            Exportar CSV
          </a>
          {isPro ? (
            <a
              href={`/reports/print?${printQuery}`}
              target="_blank"
              rel="noreferrer"
              className={cn(buttonVariants({ size: "lg" }), "h-10 gap-2")}
            >
              <Printer className="size-4" aria-hidden="true" />
              Exportar PDF
            </a>
          ) : (
            <Link
              href="/settings/billing"
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "h-10 gap-2",
              )}
            >
              <Printer className="size-4" aria-hidden="true" />
              PDF no Pro
            </Link>
          )}
        </div>
      </div>

      <PeriodFilter range={period.range} from={period.from} to={period.to} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {[
          ["Receitas realizadas", data.cards.realizedIncome],
          ["Despesas realizadas", data.cards.realizedExpense],
          ["Resultado realizado", data.cards.realizedResult],
          ["A receber", data.cards.receivable],
          ["A pagar", data.cards.payable],
        ].map(([label, value]) => (
          <Card key={label}>
            <CardHeader>
              <CardDescription>{label}</CardDescription>
              <CardTitle className="text-xl">{formatCurrency(value)}</CardTitle>
            </CardHeader>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Receitas vs. despesas</CardTitle>
            <CardDescription>Valores realizados por mês.</CardDescription>
          </CardHeader>
          <CardContent>
            <IncomeExpenseChart data={data.monthly} />
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Evolução do resultado</CardTitle>
            <CardDescription>Resultado mensal e acumulado.</CardDescription>
          </CardHeader>
          <CardContent>
            <MonthlyEvolutionChart data={data.monthly} />
          </CardContent>
        </Card>

        {isPro ? (
          <>
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  Despesas por categoria
                </CardTitle>
                <CardDescription>Somente despesas pagas.</CardDescription>
              </CardHeader>
              <CardContent>
                <ExpenseCategoryChart data={data.expensesByCategory} />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  Receitas por cliente
                </CardTitle>
                <CardDescription>Somente receitas pagas.</CardDescription>
              </CardHeader>
              <CardContent>
                <CustomerRevenueChart data={data.revenueByCustomer} />
              </CardContent>
            </Card>
          </>
        ) : (
          <AdvancedReportsUpgrade />
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <FileText className="size-4 text-primary" aria-hidden="true" />
            Fluxo de caixa realizado e previsto
          </CardTitle>
          <CardDescription>
            Por mês: valores pagos e pendentes no período.
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs text-muted-foreground">
                <th className="py-2">Mês</th>
                <th className="py-2 text-right">Receitas pagas</th>
                <th className="py-2 text-right">Despesas pagas</th>
                <th className="py-2 text-right">Resultado</th>
                <th className="py-2 text-right">A receber</th>
                <th className="py-2 text-right">A pagar</th>
              </tr>
            </thead>
            <tbody>
              {data.monthly.map((month) => (
                <tr key={month.key} className="border-b border-border/60">
                  <td className="py-2">{month.label}</td>
                  <td className="py-2 text-right">
                    {formatCurrency(month.income)}
                  </td>
                  <td className="py-2 text-right">
                    {formatCurrency(month.expense)}
                  </td>
                  <td
                    className={cn(
                      "py-2 text-right",
                      month.result < 0 && "text-destructive",
                    )}
                  >
                    {formatCurrency(month.result)}
                  </td>
                  <td className="py-2 text-right">
                    {formatCurrency(month.pendingIncome)}
                  </td>
                  <td className="py-2 text-right">
                    {formatCurrency(month.pendingExpense)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {isPro ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Despesas por categoria
              </CardTitle>
              <CardDescription>
                Participação no total de despesas pagas.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {data.expensesByCategory.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Nenhuma despesa paga no período.
                </p>
              ) : (
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-border text-xs text-muted-foreground">
                      <th className="py-2">Categoria</th>
                      <th className="py-2 text-right">Valor</th>
                      <th className="py-2 text-right">%</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.expensesByCategory.map((category) => (
                      <tr
                        key={category.name}
                        className="border-b border-border/60"
                      >
                        <td className="py-2">
                          <span className="inline-flex items-center gap-2">
                            <span
                              className="size-2.5 rounded-full border border-black/10"
                              style={{
                                backgroundColor: category.color ?? "#94a3b8",
                              }}
                            />
                            {category.name}
                          </span>
                        </td>
                        <td className="py-2 text-right">
                          {formatCurrency(category.value)}
                        </td>
                        <td className="py-2 text-right">
                          {totalExpenses > 0
                            ? `${((category.value / totalExpenses) * 100).toFixed(1)}%`
                            : "0%"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Receitas por cliente</CardTitle>
              <CardDescription>
                Participação no total de receitas pagas.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {data.revenueByCustomer.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Nenhuma receita paga no período.
                </p>
              ) : (
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-border text-xs text-muted-foreground">
                      <th className="py-2">Cliente</th>
                      <th className="py-2 text-right">Valor</th>
                      <th className="py-2 text-right">%</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.revenueByCustomer.map((customer) => (
                      <tr
                        key={customer.name}
                        className="border-b border-border/60"
                      >
                        <td className="py-2">{customer.name}</td>
                        <td className="py-2 text-right">
                          {formatCurrency(customer.value)}
                        </td>
                        <td className="py-2 text-right">
                          {totalRevenue > 0
                            ? `${((customer.value / totalRevenue) * 100).toFixed(1)}%`
                            : "0%"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </CardContent>
          </Card>
        </div>
      ) : (
        <AdvancedReportsUpgrade />
      )}
    </div>
  );
}
