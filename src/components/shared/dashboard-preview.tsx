import {
  ArrowDownLeft,
  ArrowUpRight,
  Building2,
  CalendarDays,
  TrendingUp,
} from "lucide-react";

import { formatCurrency } from "@/lib/format";

const bars = [
  { label: "Jul", income: 48, expense: 30 },
  { label: "Ago", income: 62, expense: 38 },
  { label: "Set", income: 54, expense: 44 },
  { label: "Out", income: 76, expense: 41 },
  { label: "Nov", income: 68, expense: 52 },
  { label: "Dez", income: 92, expense: 47 },
];

const transactions = [
  {
    description: "Projeto site institucional",
    customer: "Studio Aurora",
    amount: 4800,
    type: "income" as const,
    date: "04 dez",
  },
  {
    description: "Assinatura ferramentas",
    customer: "Ferramentas digitais",
    amount: 289.9,
    type: "expense" as const,
    date: "03 dez",
  },
  {
    description: "Consultoria mensal",
    customer: "Padaria Bom Pão",
    amount: 2200,
    type: "income" as const,
    date: "02 dez",
  },
];

export function DashboardPreview() {
  return (
    <div className="relative mx-auto w-full max-w-lg">
      <div
        className="absolute -inset-4 -z-10 rounded-3xl bg-primary/10 blur-2xl"
        aria-hidden="true"
      />

      <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-xl shadow-primary/5">
        <div className="flex items-center justify-between border-b border-border/70 px-5 py-4">
          <div>
            <p className="text-xs text-muted-foreground">Visão geral</p>
            <p className="text-sm font-medium">Dezembro de 2026</p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
            <TrendingUp className="size-3" aria-hidden="true" />
            +18,4%
          </span>
        </div>

        <div className="grid grid-cols-3 gap-3 px-5 pt-5">
          <div className="col-span-3 rounded-xl border border-border/70 bg-muted/30 p-4">
            <p className="text-xs text-muted-foreground">Saldo consolidado</p>
            <p className="mt-1 text-2xl font-semibold tracking-tight">
              {formatCurrency(24860)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Realizado em 3 contas ativas
            </p>
          </div>

          <div className="rounded-xl border border-border/70 p-3">
            <p className="flex items-center gap-1 text-[11px] text-muted-foreground">
              <ArrowUpRight
                className="size-3 text-primary"
                aria-hidden="true"
              />
              Receitas
            </p>
            <p className="mt-1 text-sm font-semibold">
              {formatCurrency(18400)}
            </p>
          </div>

          <div className="rounded-xl border border-border/70 p-3">
            <p className="flex items-center gap-1 text-[11px] text-muted-foreground">
              <ArrowDownLeft
                className="size-3 text-destructive"
                aria-hidden="true"
              />
              Despesas
            </p>
            <p className="mt-1 text-sm font-semibold">{formatCurrency(7320)}</p>
          </div>

          <div className="rounded-xl border border-border/70 p-3">
            <p className="flex items-center gap-1 text-[11px] text-muted-foreground">
              <Building2 className="size-3" aria-hidden="true" />
              Resultado
            </p>
            <p className="mt-1 text-sm font-semibold">
              {formatCurrency(11080)}
            </p>
          </div>
        </div>

        <div className="px-5 pt-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium">Receitas vs. despesas</p>
            <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
              <CalendarDays className="size-3" aria-hidden="true" />6 meses
            </span>
          </div>

          <div className="mt-4 flex h-28 items-end gap-3" aria-hidden="true">
            {bars.map((bar) => (
              <div
                key={bar.label}
                className="flex flex-1 flex-col items-center gap-1.5"
              >
                <div className="flex h-24 w-full items-end justify-center gap-1">
                  <div
                    className="w-2.5 rounded-t-sm bg-primary/80"
                    style={{ height: `${bar.income}%` }}
                  />
                  <div
                    className="w-2.5 rounded-t-sm bg-muted-foreground/25"
                    style={{ height: `${bar.expense}%` }}
                  />
                </div>
                <span className="text-[10px] text-muted-foreground">
                  {bar.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-5 border-t border-border/70 px-5 py-4">
          <p className="text-xs font-medium">Últimas movimentações</p>
          <ul className="mt-3 space-y-3">
            {transactions.map((transaction) => (
              <li
                key={transaction.description}
                className="flex items-center justify-between gap-3"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className={
                      transaction.type === "income"
                        ? "flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary"
                        : "flex size-7 shrink-0 items-center justify-center rounded-full bg-destructive/10 text-destructive"
                    }
                  >
                    {transaction.type === "income" ? (
                      <ArrowUpRight className="size-3.5" aria-hidden="true" />
                    ) : (
                      <ArrowDownLeft className="size-3.5" aria-hidden="true" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium">
                      {transaction.description}
                    </p>
                    <p className="truncate text-[11px] text-muted-foreground">
                      {transaction.customer} · {transaction.date}
                    </p>
                  </div>
                </div>
                <span
                  className={
                    transaction.type === "income"
                      ? "shrink-0 text-xs font-medium text-primary"
                      : "shrink-0 text-xs font-medium text-destructive"
                  }
                >
                  {transaction.type === "income" ? "+" : "−"}
                  {formatCurrency(transaction.amount)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
