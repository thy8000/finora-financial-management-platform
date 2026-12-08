"use client";

import { usePathname } from "next/navigation";

import { buttonVariants } from "@/components/ui/button";
import { PERIOD_RANGES } from "@/features/dashboard/period";
import { cn } from "@/lib/utils";

const FIELD_CLASS =
  "h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30";

export function PeriodFilter({
  range,
  from,
  to,
}: {
  range: string;
  from: string;
  to: string;
}) {
  const pathname = usePathname();

  return (
    <form
      method="get"
      action={pathname}
      className="flex flex-col gap-3 rounded-xl border border-border/70 bg-card p-4 sm:flex-row sm:items-end"
    >
      <div className="space-y-1 sm:w-48">
        <label
          htmlFor="period-range"
          className="text-xs font-medium text-muted-foreground"
        >
          Período
        </label>
        <select
          id="period-range"
          name="range"
          defaultValue={range}
          className={FIELD_CLASS}
        >
          {PERIOD_RANGES.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1 sm:w-40">
        <label
          htmlFor="period-from"
          className="text-xs font-medium text-muted-foreground"
        >
          De
        </label>
        <input
          id="period-from"
          name="from"
          type="date"
          defaultValue={from}
          className={FIELD_CLASS}
        />
      </div>

      <div className="space-y-1 sm:w-40">
        <label
          htmlFor="period-to"
          className="text-xs font-medium text-muted-foreground"
        >
          Até
        </label>
        <input
          id="period-to"
          name="to"
          type="date"
          defaultValue={to}
          className={FIELD_CLASS}
        />
      </div>

      <button
        type="submit"
        className={cn(buttonVariants({ size: "sm" }), "h-8")}
      >
        Aplicar
      </button>
    </form>
  );
}
