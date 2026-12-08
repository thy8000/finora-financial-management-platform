import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const SELECT_CLASS =
  "h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30";

export function InvoiceFilters({
  filters,
  customers,
}: {
  filters: {
    q?: string;
    status?: string;
    customerId?: string;
    from?: string;
    to?: string;
  };
  customers: Array<{ id: string; name: string }>;
}) {
  return (
    <form
      method="get"
      className="grid gap-3 rounded-xl border border-border/70 bg-card p-4 sm:grid-cols-2 lg:grid-cols-4"
    >
      <div className="space-y-1 lg:col-span-2">
        <label
          htmlFor="invoice-q"
          className="text-xs font-medium text-muted-foreground"
        >
          Buscar
        </label>
        <input
          id="invoice-q"
          name="q"
          defaultValue={filters.q}
          placeholder="Número, descrição ou cliente"
          className={SELECT_CLASS}
        />
      </div>

      <div className="space-y-1">
        <label
          htmlFor="invoice-status"
          className="text-xs font-medium text-muted-foreground"
        >
          Status
        </label>
        <select
          id="invoice-status"
          name="status"
          defaultValue={filters.status ?? ""}
          className={SELECT_CLASS}
        >
          <option value="">Todos</option>
          <option value="PENDING">Pendentes</option>
          <option value="PARTIALLY_PAID">Parcialmente pagas</option>
          <option value="PAID">Pagas</option>
          <option value="OVERDUE">Atrasadas</option>
          <option value="CANCELLED">Canceladas</option>
        </select>
      </div>

      <div className="space-y-1">
        <label
          htmlFor="invoice-customer"
          className="text-xs font-medium text-muted-foreground"
        >
          Cliente
        </label>
        <select
          id="invoice-customer"
          name="customerId"
          defaultValue={filters.customerId ?? ""}
          className={SELECT_CLASS}
        >
          <option value="">Todos</option>
          {customers.map((customer) => (
            <option key={customer.id} value={customer.id}>
              {customer.name}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1">
        <label
          htmlFor="invoice-from"
          className="text-xs font-medium text-muted-foreground"
        >
          Vence de
        </label>
        <input
          id="invoice-from"
          name="from"
          type="date"
          defaultValue={filters.from}
          className={SELECT_CLASS}
        />
      </div>

      <div className="space-y-1">
        <label
          htmlFor="invoice-to"
          className="text-xs font-medium text-muted-foreground"
        >
          Vence até
        </label>
        <input
          id="invoice-to"
          name="to"
          type="date"
          defaultValue={filters.to}
          className={SELECT_CLASS}
        />
      </div>

      <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-4">
        <button
          type="submit"
          className={cn(buttonVariants({ size: "sm" }), "h-8 gap-2")}
        >
          Filtrar
        </button>
        <Link
          href="/invoices"
          className={cn(
            buttonVariants({ variant: "ghost", size: "sm" }),
            "h-8",
          )}
        >
          Limpar
        </Link>
      </div>
    </form>
  );
}
