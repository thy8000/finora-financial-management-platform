import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type TransactionFiltersProps = {
  filters: {
    q?: string;
    from?: string;
    to?: string;
    type?: string;
    status?: string;
    accountId?: string;
    categoryId?: string;
  };
  accounts: Array<{ id: string; name: string; isActive: boolean }>;
  categories: Array<{
    id: string;
    name: string;
    type: "INCOME" | "EXPENSE";
    isActive: boolean;
  }>;
};

const SELECT_CLASS =
  "h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30";

export function TransactionFilters({
  filters,
  accounts,
  categories,
}: TransactionFiltersProps) {
  return (
    <form
      method="get"
      className="grid gap-3 rounded-xl border border-border/70 bg-card p-4 sm:grid-cols-2 lg:grid-cols-4"
    >
      <div className="space-y-1 lg:col-span-2">
        <label
          htmlFor="filter-q"
          className="text-xs font-medium text-muted-foreground"
        >
          Buscar
        </label>
        <input
          id="filter-q"
          name="q"
          defaultValue={filters.q}
          placeholder="Descrição da transação"
          className={SELECT_CLASS}
        />
      </div>

      <div className="space-y-1">
        <label
          htmlFor="filter-type"
          className="text-xs font-medium text-muted-foreground"
        >
          Tipo
        </label>
        <select
          id="filter-type"
          name="type"
          defaultValue={filters.type ?? ""}
          className={SELECT_CLASS}
        >
          <option value="">Todos</option>
          <option value="INCOME">Receitas</option>
          <option value="EXPENSE">Despesas</option>
        </select>
      </div>

      <div className="space-y-1">
        <label
          htmlFor="filter-status"
          className="text-xs font-medium text-muted-foreground"
        >
          Status
        </label>
        <select
          id="filter-status"
          name="status"
          defaultValue={filters.status ?? ""}
          className={SELECT_CLASS}
        >
          <option value="">Todos</option>
          <option value="PENDING">Pendentes</option>
          <option value="PAID">Pagas</option>
          <option value="OVERDUE">Atrasadas</option>
          <option value="CANCELLED">Canceladas</option>
        </select>
      </div>

      <div className="space-y-1">
        <label
          htmlFor="filter-account"
          className="text-xs font-medium text-muted-foreground"
        >
          Conta
        </label>
        <select
          id="filter-account"
          name="accountId"
          defaultValue={filters.accountId ?? ""}
          className={SELECT_CLASS}
        >
          <option value="">Todas</option>
          {accounts.map((account) => (
            <option key={account.id} value={account.id}>
              {account.name}
              {!account.isActive ? " (arquivada)" : ""}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1">
        <label
          htmlFor="filter-category"
          className="text-xs font-medium text-muted-foreground"
        >
          Categoria
        </label>
        <select
          id="filter-category"
          name="categoryId"
          defaultValue={filters.categoryId ?? ""}
          className={SELECT_CLASS}
        >
          <option value="">Todas</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
              {!category.isActive ? " (arquivada)" : ""}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1">
        <label
          htmlFor="filter-from"
          className="text-xs font-medium text-muted-foreground"
        >
          De
        </label>
        <input
          id="filter-from"
          name="from"
          type="date"
          defaultValue={filters.from}
          className={SELECT_CLASS}
        />
      </div>

      <div className="space-y-1">
        <label
          htmlFor="filter-to"
          className="text-xs font-medium text-muted-foreground"
        >
          Até
        </label>
        <input
          id="filter-to"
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
          href="/transactions"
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
