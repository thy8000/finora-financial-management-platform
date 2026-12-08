import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, Pencil, UserRound } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { TransactionCancelButton } from "@/features/transactions/components/transaction-cancel-button";
import { TransactionPayButton } from "@/features/transactions/components/transaction-pay-button";
import { TransactionStatusBadge } from "@/features/transactions/components/transaction-status-badge";
import { getTransactionDetail } from "@/features/transactions/queries";
import { formatCivilDate, isOverdue } from "@/lib/date";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { requireActiveOrganization } from "@/server/organizations/active";
import { can } from "@/server/permissions";

type TransactionDetailPageProps = {
  params: Promise<{ id: string }>;
};

export default async function TransactionDetailPage({
  params,
}: TransactionDetailPageProps) {
  const { id } = await params;
  const { organization, membership } = await requireActiveOrganization();
  const transaction = await getTransactionDetail(organization.id, id);

  if (!transaction) {
    notFound();
  }

  const overdue = isOverdue(transaction.status, transaction.dueDate);
  const canUpdate = can(membership.role, "transactions:update");
  const canCancel = can(membership.role, "transactions:cancel");
  const isIncome = transaction.type === "INCOME";

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link
          href="/transactions"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Voltar para transações
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold tracking-tight">
            {transaction.description}
          </h1>
          <TransactionStatusBadge
            status={transaction.status}
            overdue={overdue}
          />
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          Lançamento de {isIncome ? "receita" : "despesa"} em{" "}
          {transaction.financialAccount.name}.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Detalhes</CardTitle>
          <CardDescription>
            Informações do lançamento e do histórico.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="flex items-center justify-between gap-4 border-b border-border/60 pb-3">
            <span className="text-muted-foreground">Valor</span>
            <span
              className={cn(
                "text-lg font-semibold",
                isIncome ? "text-primary" : "text-destructive",
              )}
            >
              {isIncome ? "+" : "−"}{" "}
              {formatCurrency(transaction.amount.toString())}
            </span>
          </div>

          <div className="flex items-center justify-between gap-4 border-b border-border/60 pb-3">
            <span className="text-muted-foreground">Tipo</span>
            <span>{isIncome ? "Receita" : "Despesa"}</span>
          </div>

          <div className="flex items-center justify-between gap-4 border-b border-border/60 pb-3">
            <span className="text-muted-foreground">Conta</span>
            <span>{transaction.financialAccount.name}</span>
          </div>

          <div className="flex items-center justify-between gap-4 border-b border-border/60 pb-3">
            <span className="text-muted-foreground">Categoria</span>
            <span className="inline-flex items-center gap-2">
              {transaction.category ? (
                <>
                  <span
                    className="size-2.5 rounded-full border border-black/10"
                    style={{
                      backgroundColor: transaction.category.color ?? "#94a3b8",
                    }}
                  />
                  {transaction.category.name}
                </>
              ) : (
                "Sem categoria"
              )}
            </span>
          </div>

          <div className="flex items-center justify-between gap-4 border-b border-border/60 pb-3">
            <span className="text-muted-foreground">Data da transação</span>
            <span>{formatCivilDate(transaction.transactionDate)}</span>
          </div>

          <div className="flex items-center justify-between gap-4 border-b border-border/60 pb-3">
            <span className="text-muted-foreground">Vencimento</span>
            <span>
              {transaction.dueDate
                ? formatCivilDate(transaction.dueDate)
                : "Sem vencimento"}
            </span>
          </div>

          {transaction.paidAt ? (
            <div className="flex items-center justify-between gap-4 border-b border-border/60 pb-3">
              <span className="text-muted-foreground">Pago em</span>
              <span>{formatDate(transaction.paidAt)}</span>
            </div>
          ) : null}

          {transaction.cancelledAt ? (
            <>
              <div className="flex items-center justify-between gap-4 border-b border-border/60 pb-3">
                <span className="text-muted-foreground">Cancelado em</span>
                <span>{formatDateTime(transaction.cancelledAt)}</span>
              </div>
              {transaction.cancellationReason ? (
                <div className="flex items-center justify-between gap-4 border-b border-border/60 pb-3">
                  <span className="text-muted-foreground">Motivo</span>
                  <span className="text-right">
                    {transaction.cancellationReason}
                  </span>
                </div>
              ) : null}
            </>
          ) : null}

          <div className="flex items-center justify-between gap-4">
            <span className="text-muted-foreground">Criado por</span>
            <span className="inline-flex items-center gap-1.5">
              <UserRound className="size-3.5" aria-hidden="true" />
              {transaction.createdBy.name ?? transaction.createdBy.email}
            </span>
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center gap-3">
        {canUpdate && transaction.status !== "CANCELLED" ? (
          <Link
            href={`/transactions/${transaction.id}/edit`}
            className={cn(
              buttonVariants({ variant: "outline", size: "lg" }),
              "h-10 gap-2",
            )}
          >
            <Pencil className="size-4" aria-hidden="true" />
            Editar
          </Link>
        ) : null}

        {canUpdate && transaction.status === "PENDING" ? (
          <TransactionPayButton transactionId={transaction.id} />
        ) : null}

        {canCancel && transaction.status !== "CANCELLED" ? (
          <TransactionCancelButton transactionId={transaction.id} withReason />
        ) : null}

        <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
          <CalendarDays className="size-3.5" aria-hidden="true" />
          Atualizado em {formatDateTime(transaction.updatedAt)}
        </span>
      </div>
    </div>
  );
}
