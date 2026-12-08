import { cn } from "@/lib/utils";

const STATUS_LABELS = {
  PENDING: "Pendente",
  PAID: "Pago",
  CANCELLED: "Cancelado",
  OVERDUE: "Atrasada",
} as const;

const STATUS_CLASSES = {
  PENDING:
    "border-amber-300/60 bg-amber-50 text-amber-800 dark:border-amber-400/30 dark:bg-amber-950/40 dark:text-amber-300",
  PAID: "border-primary/30 bg-primary/10 text-primary",
  CANCELLED:
    "border-border bg-muted text-muted-foreground line-through decoration-muted-foreground/40",
  OVERDUE:
    "border-destructive/30 bg-destructive/10 text-destructive dark:border-destructive/40 dark:bg-destructive/20",
} as const;

export function TransactionStatusBadge({
  status,
  overdue = false,
}: {
  status: "PENDING" | "PAID" | "CANCELLED";
  overdue?: boolean;
}) {
  const key = overdue && status === "PENDING" ? "OVERDUE" : status;

  return (
    <span
      className={cn(
        "inline-flex w-fit rounded-full border px-2.5 py-1 text-xs font-medium",
        STATUS_CLASSES[key],
      )}
    >
      {STATUS_LABELS[key]}
    </span>
  );
}
