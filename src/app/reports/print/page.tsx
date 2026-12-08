import type { Metadata } from "next";
import Link from "next/link";

import { FinoraLogo } from "@/components/shared/finora-logo";
import { buttonVariants } from "@/components/ui/button";
import { resolvePeriod } from "@/features/dashboard/period";
import { getDashboardData } from "@/features/dashboard/services";
import { PrintButton } from "@/features/reports/components/print-button";
import { getOrganizationPlan } from "@/features/subscriptions/services";
import { formatCurrency, formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { requireActiveOrganization } from "@/server/organizations/active";

export const metadata: Metadata = {
  title: "Relatório financeiro",
  description: "Relatório financeiro do Finora para impressão ou PDF.",
};

type PrintReportPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function firstValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function PrintReportPage({
  searchParams,
}: PrintReportPageProps) {
  const { organization } = await requireActiveOrganization();
  const planInfo = await getOrganizationPlan(organization.id);

  if (!planInfo.limits.pdfExport) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-xl flex-col items-center justify-center gap-4 bg-white p-8 text-center text-foreground">
        <FinoraLogo />
        <h1 className="text-2xl font-semibold tracking-tight">
          Relatório em PDF é um recurso Pro
        </h1>
        <p className="text-sm text-muted-foreground">
          Faça upgrade para exportar o relatório financeiro em PDF. O CSV
          continua disponível no plano Free.
        </p>
        <Link
          href="/settings/billing"
          className={cn(buttonVariants({ size: "lg" }), "h-10")}
        >
          Ver planos
        </Link>
      </main>
    );
  }

  const params = await searchParams;
  const period = resolvePeriod({
    range: firstValue(params.range),
    from: firstValue(params.from),
    to: firstValue(params.to),
  });
  const data = await getDashboardData(organization.id, period);
  const totalExpenses = data.expensesByCategory.reduce(
    (total, category) => total + category.value,
    0,
  );
  const totalRevenue = data.revenueByCustomer.reduce(
    (total, customer) => total + customer.value,
    0,
  );

  return (
    <main className="mx-auto max-w-4xl bg-white p-8 text-foreground print:p-0">
      <div className="flex items-start justify-between gap-4">
        <div>
          <FinoraLogo />
          <h1 className="mt-6 text-2xl font-semibold tracking-tight">
            Relatório financeiro
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {organization.name} · {period.label}
          </p>
          <p className="text-xs text-muted-foreground">
            Gerado em {formatDate(new Date())}
          </p>
        </div>
        <PrintButton />
      </div>

      <section className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {[
          ["Saldo atual", data.cards.balance],
          ["Receitas realizadas", data.cards.realizedIncome],
          ["Despesas realizadas", data.cards.realizedExpense],
          ["Resultado realizado", data.cards.realizedResult],
          ["Contas a pagar", data.cards.payable],
          ["Contas a receber", data.cards.receivable],
        ].map(([label, value]) => (
          <div key={label} className="rounded-lg border border-border p-3">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="mt-1 text-lg font-semibold">
              {formatCurrency(value)}
            </p>
          </div>
        ))}
      </section>

      <section className="mt-8">
        <h2 className="text-base font-semibold">Fluxo mensal</h2>
        <p className="text-xs text-muted-foreground">
          Realizado = transações pagas. Previsto = transações pendentes.
        </p>
        <table className="mt-3 w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-border">
              <th className="py-2">Mês</th>
              <th className="py-2 text-right">Receitas pagas</th>
              <th className="py-2 text-right">Despesas pagas</th>
              <th className="py-2 text-right">Resultado</th>
              <th className="py-2 text-right">Previsto a receber</th>
              <th className="py-2 text-right">Previsto a pagar</th>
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
                <td className="py-2 text-right">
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
      </section>

      <section className="mt-8 grid gap-6 sm:grid-cols-2">
        <div>
          <h2 className="text-base font-semibold">Despesas por categoria</h2>
          {data.expensesByCategory.length === 0 ? (
            <p className="mt-2 text-xs text-muted-foreground">
              Nenhuma despesa paga no período.
            </p>
          ) : (
            <table className="mt-3 w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-border">
                  <th className="py-2">Categoria</th>
                  <th className="py-2 text-right">Valor</th>
                  <th className="py-2 text-right">%</th>
                </tr>
              </thead>
              <tbody>
                {data.expensesByCategory.map((category) => (
                  <tr key={category.name} className="border-b border-border/60">
                    <td className="py-2">{category.name}</td>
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
        </div>

        <div>
          <h2 className="text-base font-semibold">Receitas por cliente</h2>
          {data.revenueByCustomer.length === 0 ? (
            <p className="mt-2 text-xs text-muted-foreground">
              Nenhuma receita paga no período.
            </p>
          ) : (
            <table className="mt-3 w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-border">
                  <th className="py-2">Cliente</th>
                  <th className="py-2 text-right">Valor</th>
                  <th className="py-2 text-right">%</th>
                </tr>
              </thead>
              <tbody>
                {data.revenueByCustomer.map((customer) => (
                  <tr key={customer.name} className="border-b border-border/60">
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
        </div>
      </section>

      <p className="mt-10 border-t border-border pt-4 text-[10px] text-muted-foreground">
        Finora · Relatório gerado a partir dos lançamentos da organização. Para
        salvar em PDF, use a opção “Salvar como PDF” na janela de impressão.
      </p>
    </main>
  );
}
