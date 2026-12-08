import { randomUUID } from "node:crypto";

import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Banknote,
  CheckCircle2,
  FileText,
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
import { InvoiceCancelButton } from "@/features/invoices/components/invoice-cancel-button";
import { InvoiceStatusBadge } from "@/features/invoices/components/invoice-status-badge";
import { PaymentForm } from "@/features/invoices/components/payment-form";
import {
  getInvoiceDetail,
  getPaymentFormOptions,
} from "@/features/invoices/services";
import { formatCivilDate, isInvoiceOverdue } from "@/lib/date";
import { formatCurrency, formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { requireActiveOrganization } from "@/server/organizations/active";

const METHOD_LABELS = {
  CASH: "Dinheiro",
  BANK_TRANSFER: "Transferência bancária",
  PIX: "Pix",
  CREDIT_CARD: "Cartão de crédito",
  DEBIT_CARD: "Cartão de débito",
  BOLETO: "Boleto",
  OTHER: "Outro",
} as const;

type InvoiceDetailPageProps = {
  params: Promise<{ id: string }>;
};

export default async function InvoiceDetailPage({
  params,
}: InvoiceDetailPageProps) {
  const { id } = await params;
  const { organization } = await requireActiveOrganization();
  const invoice = await getInvoiceDetail(organization.id, id);

  if (!invoice) {
    notFound();
  }

  const accounts = await getPaymentFormOptions(organization.id);
  const overdue = isInvoiceOverdue(invoice.status, invoice.dueDate);
  const remaining = invoice.total.minus(invoice.amountPaid).toFixed(2);
  const canReceive =
    invoice.status !== "PAID" &&
    invoice.status !== "CANCELLED" &&
    !invoice.total.minus(invoice.amountPaid).lte(0);
  const canCancel =
    invoice.status !== "CANCELLED" &&
    invoice.amountPaid.eq(0) &&
    invoice.payments.length === 0;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <Link
          href="/invoices"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Voltar para cobranças
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold tracking-tight">
            Cobrança {invoice.number}
          </h1>
          <InvoiceStatusBadge status={invoice.status} overdue={overdue} />
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          Emitida em {formatCivilDate(invoice.issueDate)} · vence em{" "}
          {formatCivilDate(invoice.dueDate)}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader>
            <CardDescription>Total</CardDescription>
            <CardTitle className="text-xl">
              {formatCurrency(invoice.total.toString())}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Pago</CardDescription>
            <CardTitle className="text-xl text-primary">
              {formatCurrency(invoice.amountPaid.toString())}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Restante</CardDescription>
            <CardTitle className="text-xl">
              {formatCurrency(remaining)}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <UserRound className="size-4 text-primary" aria-hidden="true" />
            Cliente
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <Link
            href={`/customers/${invoice.customer.id}`}
            className="font-medium underline-offset-4 hover:underline"
          >
            {invoice.customer.name}
          </Link>
          <p className="text-muted-foreground">
            {[invoice.customer.email, invoice.customer.document]
              .filter(Boolean)
              .join(" · ") || "Sem contato cadastrado"}
          </p>
          {invoice.description ? (
            <p className="text-muted-foreground">{invoice.description}</p>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <FileText className="size-4 text-primary" aria-hidden="true" />
            Itens
          </CardTitle>
          <CardDescription>
            Subtotal {formatCurrency(invoice.subtotal.toString())} · desconto{" "}
            {formatCurrency(invoice.discount.toString())}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="divide-y divide-border/60">
            {invoice.items.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div>
                  <p className="text-sm font-medium">{item.description}</p>
                  <p className="text-xs text-muted-foreground">
                    {item.quantity.toString()} ×{" "}
                    {formatCurrency(item.unitPrice.toString())}
                  </p>
                </div>
                <p className="text-sm font-medium">
                  {formatCurrency(item.total.toString())}
                </p>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Banknote className="size-4 text-primary" aria-hidden="true" />
            Pagamentos ({invoice.payments.length})
          </CardTitle>
          <CardDescription>
            Pagamentos totais ou parciais vinculados a esta cobrança.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {invoice.payments.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Nenhum pagamento registrado.
            </p>
          ) : (
            <ul className="divide-y divide-border/60">
              {invoice.payments.map((payment) => (
                <li
                  key={payment.id}
                  className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="text-sm font-medium">
                      {formatCurrency(payment.amount.toString())} ·{" "}
                      {METHOD_LABELS[payment.method]}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatDate(payment.paidAt)} ·{" "}
                      {payment.financialAccount?.name ?? "Sem conta"}
                      {payment.reference ? ` · ${payment.reference}` : ""}
                    </p>
                  </div>
                  {payment.transactionId ? (
                    <Link
                      href={`/transactions/${payment.transactionId}`}
                      className={cn(
                        buttonVariants({ variant: "ghost", size: "sm" }),
                      )}
                    >
                      Ver transação
                    </Link>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {invoice.status === "PAID" ? (
        <Card className="border-primary/30 bg-primary/5">
          <CardContent className="flex items-center gap-2 pt-4 text-sm text-primary">
            <CheckCircle2 className="size-4" aria-hidden="true" />
            Cobrança totalmente paga.
            {invoice.paidAt ? ` Em ${formatDate(invoice.paidAt)}.` : ""}
          </CardContent>
        </Card>
      ) : null}

      {canReceive ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Wallet className="size-4 text-primary" aria-hidden="true" />
              Registrar pagamento
            </CardTitle>
            <CardDescription>
              O pagamento gera uma receita paga na conta escolhida.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {accounts.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Crie uma conta financeira ativa para registrar pagamentos.
              </p>
            ) : (
              <PaymentForm
                key={remaining}
                invoiceId={invoice.id}
                remaining={remaining}
                idempotencyKey={randomUUID()}
                accounts={accounts}
              />
            )}
          </CardContent>
        </Card>
      ) : null}

      {canCancel ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Cancelar cobrança</CardTitle>
            <CardDescription>
              Só é possível cancelar cobranças sem pagamentos.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <InvoiceCancelButton
              invoiceId={invoice.id}
              invoiceNumber={invoice.number}
            />
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
