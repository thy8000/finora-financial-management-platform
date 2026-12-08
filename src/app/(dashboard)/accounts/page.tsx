import Link from "next/link";
import Decimal from "decimal.js";
import { ArrowRight, Plus, Wallet } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { AccountActiveButton } from "@/features/accounts/components/account-active-button";
import { getAccountsWithBalances } from "@/features/accounts/services";
import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";
import { requireActiveOrganization } from "@/server/organizations/active";
import { can } from "@/server/permissions";

const TYPE_LABELS = {
  CHECKING: "Conta corrente",
  SAVINGS: "Poupança",
  CASH: "Caixa",
  INVESTMENT: "Investimento",
  OTHER: "Outra",
} as const;

export default async function AccountsPage() {
  const { organization, membership } = await requireActiveOrganization();
  const accounts = await getAccountsWithBalances(organization.id);
  const canManage = can(membership.role, "accounts:manage");
  const totalBalance = accounts
    .filter((account) => account.isActive)
    .reduce((total, account) => total.plus(account.balance), new Decimal(0))
    .toFixed(2);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-muted-foreground">Financeiro</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">Contas</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Contas bancárias, caixa e investimentos da organização.
          </p>
        </div>

        {canManage ? (
          <Link
            href="/accounts/new"
            className={cn(buttonVariants({ size: "lg" }), "h-10 gap-2")}
          >
            <Plus className="size-4" aria-hidden="true" />
            Nova conta
          </Link>
        ) : null}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Wallet className="size-4 text-primary" aria-hidden="true" />
            Saldo consolidado
          </CardTitle>
          <CardDescription>
            Saldo inicial + receitas pagas − despesas pagas.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-3xl font-semibold tracking-tight">
            {formatCurrency(totalBalance)}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {accounts.filter((account) => account.isActive).length} contas
            ativas
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Suas contas</CardTitle>
          <CardDescription>
            {canManage
              ? "Você pode criar, editar, arquivar e reativar contas."
              : "Você pode visualizar as contas da organização."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {accounts.length === 0 ? (
            <div className="flex flex-col items-start gap-3 rounded-xl border border-dashed border-border p-6">
              <p className="text-sm text-muted-foreground">
                Nenhuma conta cadastrada ainda.
              </p>
              {canManage ? (
                <Link
                  href="/accounts/new"
                  className={cn(
                    buttonVariants({ variant: "outline", size: "sm" }),
                    "gap-2",
                  )}
                >
                  Criar primeira conta
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              ) : null}
            </div>
          ) : (
            <ul className="divide-y divide-border/60">
              {accounts.map((account) => (
                <li
                  key={account.id}
                  className={cn(
                    "flex flex-col gap-3 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between",
                    !account.isActive && "opacity-60",
                  )}
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-medium">
                        {account.name}
                      </p>
                      {!account.isActive ? (
                        <span className="rounded-full border border-border bg-muted px-2 py-0.5 text-[10px] text-muted-foreground">
                          Arquivada
                        </span>
                      ) : null}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {TYPE_LABELS[account.type]} · {account.currency}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-4">
                    <p
                      className={cn(
                        "text-sm font-semibold",
                        account.balance.startsWith("-") && "text-destructive",
                      )}
                    >
                      {formatCurrency(account.balance)}
                    </p>

                    {canManage ? (
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/accounts/${account.id}/edit`}
                          className={cn(
                            buttonVariants({ variant: "ghost", size: "sm" }),
                          )}
                        >
                          Editar
                        </Link>
                        <AccountActiveButton
                          accountId={account.id}
                          isActive={account.isActive}
                          accountName={account.name}
                        />
                      </div>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
