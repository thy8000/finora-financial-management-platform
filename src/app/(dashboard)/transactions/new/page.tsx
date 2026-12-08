import Link from "next/link";
import { Wallet } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { TransactionForm } from "@/features/transactions/components/transaction-form";
import { getTransactionFormOptions } from "@/features/transactions/queries";
import { cn } from "@/lib/utils";
import { requireActiveOrganization } from "@/server/organizations/active";
import { can } from "@/server/permissions";

export default async function NewTransactionPage() {
  const { organization, membership } = await requireActiveOrganization();
  const { accounts, categories } = await getTransactionFormOptions(
    organization.id,
  );
  const canManageAccounts = can(membership.role, "accounts:manage");

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <p className="text-sm text-muted-foreground">Transações</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">
          Nova transação
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Registre uma receita ou despesa. Pendentes não alteram o saldo
          realizado.
        </p>
      </div>

      {accounts.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Wallet className="size-4 text-primary" aria-hidden="true" />
              Você precisa de uma conta
            </CardTitle>
            <CardDescription>
              Toda transação precisa estar vinculada a uma conta financeira.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {canManageAccounts ? (
              <Link
                href="/accounts/new"
                className={cn(buttonVariants({ size: "lg" }), "h-10 gap-2")}
              >
                Criar conta
              </Link>
            ) : (
              <p className="text-sm text-muted-foreground">
                Peça a um administrador para criar a primeira conta.
              </p>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Dados da transação</CardTitle>
            <CardDescription>
              O valor é sempre positivo; o tipo define entrada ou saída.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <TransactionForm
              mode="create"
              accounts={accounts}
              categories={categories}
            />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
