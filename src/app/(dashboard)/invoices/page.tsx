import Link from "next/link";
import { FileText, Plus } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { InvoiceFilters } from "@/features/invoices/components/invoice-filters";
import { InvoiceStatusBadge } from "@/features/invoices/components/invoice-status-badge";
import {
  getInvoiceFilterOptions,
  listInvoicesForOrganization,
} from "@/features/invoices/queries";
import { invoiceFilterSchema } from "@/features/invoices/schemas";
import { getInvoiceSummary } from "@/features/invoices/services";
import { Pagination } from "@/features/transactions/components/pagination";
import { formatCivilDate, isInvoiceOverdue } from "@/lib/date";
import { formatCurrency } from "@/lib/format";
import { normalizeSearchParams } from "@/lib/search-params";
import { cn } from "@/lib/utils";
import { requireActiveOrganization } from "@/server/organizations/active";

type InvoicesPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function InvoicesPage({
  searchParams,
}: InvoicesPageProps) {
  const { organization } = await requireActiveOrganization();
  const normalized = normalizeSearchParams(await searchParams);
  const parsed = invoiceFilterSchema.safeParse(normalized);
  const filters = parsed.success ? parsed.data : invoiceFilterSchema.parse({});

  const [{ items, page, total, totalPages }, summary, customers] =
    await Promise.all([
      listInvoicesForOrganization({
        organizationId: organization.id,
        filters,
      }),
      getInvoiceSummary(organization.id),
      getInvoiceFilterOptions(organization.id),
    ]);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-muted-foreground">Comercial</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">
            Cobranças
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Emita cobranças e acompanhe pagamentos totais e parciais.
          </p>
        </div>

        <Link
          href="/invoices/new"
          className={cn(buttonVariants({ size: "lg" }), "h-10 gap-2")}
        >
          <Plus className="size-4" aria-hidden="true" />
          Nova cobrança
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader>
            <CardDescription>Total emitido</CardDescription>
            <CardTitle className="text-xl">
              {formatCurrency(summary.issued)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Recebido</CardDescription>
            <CardTitle className="text-xl text-primary">
              {formatCurrency(summary.received)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Pendente</CardDescription>
            <CardTitle className="text-xl">
              {formatCurrency(summary.pending)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Atrasado</CardDescription>
            <CardTitle className="text-xl text-destructive">
              {formatCurrency(summary.overdue)}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <InvoiceFilters
        filters={{
          q: normalized.q,
          status: normalized.status,
          customerId: normalized.customerId,
          from: normalized.from,
          to: normalized.to,
        }}
        customers={customers}
      />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <FileText className="size-4 text-primary" aria-hidden="true" />
            Cobranças ({total})
          </CardTitle>
          <CardDescription>
            Atraso é derivado do vencimento para cobranças pendentes ou
            parcialmente pagas.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {items.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border p-6">
              <p className="text-sm text-muted-foreground">
                Nenhuma cobrança encontrada.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-border/60">
              {items.map((invoice) => {
                const remaining = invoice.total
                  .minus(invoice.amountPaid)
                  .toFixed(2);
                const overdue = isInvoiceOverdue(
                  invoice.status,
                  invoice.dueDate,
                );

                return (
                  <li
                    key={invoice.id}
                    className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 lg:flex-row lg:items-center lg:justify-between"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/invoices/${invoice.id}`}
                          className="text-sm font-medium underline-offset-4 hover:underline"
                        >
                          {invoice.number}
                        </Link>
                        <InvoiceStatusBadge
                          status={invoice.status}
                          overdue={overdue}
                        />
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {invoice.customer.name} · vence{" "}
                        {formatCivilDate(invoice.dueDate)}
                        {invoice.description ? ` · ${invoice.description}` : ""}
                      </p>
                    </div>

                    <div className="grid grid-cols-3 gap-4 text-right text-xs sm:min-w-72">
                      <div>
                        <p className="text-muted-foreground">Total</p>
                        <p className="font-medium">
                          {formatCurrency(invoice.total.toString())}
                        </p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Pago</p>
                        <p className="font-medium text-primary">
                          {formatCurrency(invoice.amountPaid.toString())}
                        </p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Restante</p>
                        <p className="font-medium">
                          {formatCurrency(remaining)}
                        </p>
                      </div>
                    </div>

                    <Link
                      href={`/invoices/${invoice.id}`}
                      className={cn(
                        buttonVariants({ variant: "ghost", size: "sm" }),
                      )}
                    >
                      Ver
                    </Link>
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
        basePath="/invoices"
      />
    </div>
  );
}
