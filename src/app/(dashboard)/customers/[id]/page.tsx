import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  FileText,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Receipt,
  UserRound,
} from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { CustomerArchiveButton } from "@/features/customers/components/customer-archive-button";
import { getCustomerDetail } from "@/features/customers/services";
import { InvoiceStatusBadge } from "@/features/invoices/components/invoice-status-badge";
import { TransactionStatusBadge } from "@/features/transactions/components/transaction-status-badge";
import { formatCivilDate, isInvoiceOverdue } from "@/lib/date";
import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";
import { requireActiveOrganization } from "@/server/organizations/active";

type CustomerDetailPageProps = {
  params: Promise<{ id: string }>;
};

export default async function CustomerDetailPage({
  params,
}: CustomerDetailPageProps) {
  const { id } = await params;
  const { organization } = await requireActiveOrganization();
  const detail = await getCustomerDetail(organization.id, id);

  if (!detail) {
    notFound();
  }

  const { customer, invoices, transactions } = detail;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <Link
          href="/customers"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Voltar para clientes
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold tracking-tight">
            {customer.name}
          </h1>
          {customer.archivedAt ? (
            <span className="rounded-full border border-border bg-muted px-2.5 py-1 text-xs text-muted-foreground">
              Arquivado
            </span>
          ) : null}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Link
          href={`/customers/${customer.id}/edit`}
          className={cn(
            buttonVariants({ variant: "outline", size: "sm" }),
            "gap-2",
          )}
        >
          <Pencil className="size-3.5" aria-hidden="true" />
          Editar
        </Link>
        <CustomerArchiveButton
          customerId={customer.id}
          customerName={customer.name}
          archived={Boolean(customer.archivedAt)}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader>
            <CardDescription>Total faturado</CardDescription>
            <CardTitle className="text-xl">
              {formatCurrency(detail.totalBilled)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Total recebido</CardDescription>
            <CardTitle className="text-xl text-primary">
              {formatCurrency(detail.totalReceived)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Saldo pendente</CardDescription>
            <CardTitle className="text-xl">
              {formatCurrency(detail.pending)}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <UserRound className="size-4 text-primary" aria-hidden="true" />
            Dados de contato
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 text-sm sm:grid-cols-2">
          <div className="flex items-center gap-2">
            <Mail
              className="size-3.5 text-muted-foreground"
              aria-hidden="true"
            />
            <span>{customer.email ?? "Sem e-mail"}</span>
          </div>
          <div className="flex items-center gap-2">
            <Phone
              className="size-3.5 text-muted-foreground"
              aria-hidden="true"
            />
            <span>{customer.phone ?? "Sem telefone"}</span>
          </div>
          <div className="flex items-center gap-2">
            <Building2
              className="size-3.5 text-muted-foreground"
              aria-hidden="true"
            />
            <span>{customer.document ?? "Sem CPF/CNPJ"}</span>
          </div>
          <div className="flex items-start gap-2 sm:col-span-2">
            <MapPin
              className="mt-0.5 size-3.5 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
            <span>
              {[
                [customer.street, customer.number].filter(Boolean).join(", "),
                customer.complement,
                customer.district,
                [customer.city, customer.state].filter(Boolean).join(" - "),
                customer.zipCode,
              ]
                .filter(Boolean)
                .join(" · ") || "Sem endereço cadastrado"}
            </span>
          </div>
          {customer.notes ? (
            <p className="text-muted-foreground sm:col-span-2">
              {customer.notes}
            </p>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <FileText className="size-4 text-primary" aria-hidden="true" />
            Cobranças ({invoices.length})
          </CardTitle>
          <CardDescription>
            Histórico de cobranças emitidas para este cliente.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {invoices.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Nenhuma cobrança emitida.
            </p>
          ) : (
            <ul className="divide-y divide-border/60">
              {invoices.map((invoice) => (
                <li
                  key={invoice.id}
                  className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <Link
                      href={`/invoices/${invoice.id}`}
                      className="text-sm font-medium underline-offset-4 hover:underline"
                    >
                      {invoice.number}
                    </Link>
                    <p className="text-xs text-muted-foreground">
                      Vence {formatCivilDate(invoice.dueDate)}
                      {invoice.description ? ` · ${invoice.description}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right text-xs">
                      <p className="font-medium">
                        {formatCurrency(invoice.total.toString())}
                      </p>
                      <p className="text-muted-foreground">
                        Pago {formatCurrency(invoice.amountPaid.toString())}
                      </p>
                    </div>
                    <InvoiceStatusBadge
                      status={invoice.status}
                      overdue={isInvoiceOverdue(
                        invoice.status,
                        invoice.dueDate,
                      )}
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
            <Receipt className="size-4 text-primary" aria-hidden="true" />
            Histórico financeiro ({transactions.length})
          </CardTitle>
          <CardDescription>
            Transações vinculadas a este cliente.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {transactions.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Nenhuma transação vinculada.
            </p>
          ) : (
            <ul className="divide-y divide-border/60">
              {transactions.map((transaction) => (
                <li
                  key={transaction.id}
                  className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <Link
                      href={`/transactions/${transaction.id}`}
                      className="truncate text-sm font-medium underline-offset-4 hover:underline"
                    >
                      {transaction.description}
                    </Link>
                    <p className="text-xs text-muted-foreground">
                      {formatCivilDate(transaction.transactionDate)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className={cn(
                        "text-sm font-semibold",
                        transaction.type === "INCOME"
                          ? "text-primary"
                          : "text-destructive",
                      )}
                    >
                      {transaction.type === "INCOME" ? "+" : "−"}{" "}
                      {formatCurrency(transaction.amount.toString())}
                    </span>
                    <TransactionStatusBadge status={transaction.status} />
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
