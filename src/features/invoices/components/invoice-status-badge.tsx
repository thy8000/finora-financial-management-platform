import { cn } from "@/lib/utils";

const STATUS_LABELS = {
  DRAFT: "Rascunho",
  PENDING: "Pendente",
  PARTIALLY_PAID: "Parcialmente paga",
  PAID: "Paga",
  OVERDUE: "Atrasada",
  CANCELLED: "Cancelada",
} as const;

const STATUS_CLASSES = {
  DRAFT: "border-border bg-muted text-muted-foreground",
  PENDING:
    "border-amber-300/60 bg-amber-50 text-amber-800 dark:border-amber-400/30 dark:bg-amber-950/40 dark:text-amber-300",
  PARTIALLY_PAID:
    "border-blue-300/50 bg-blue-50 text-blue-700 dark:border-blue-400/30 dark:bg-blue-950/40 dark:text-blue-300",
  PAID: "border-primary/30 bg-primary/10 text-primary",
  OVERDUE:
    "border-destructive/30 bg-destructive/10 text-destructive dark:border-destructive/40 dark:bg-destructive/20",
  CANCELLED:
    "border-border bg-muted text-muted-foreground line-through decoration-muted-foreground/40",
} as const;

export function InvoiceStatusBadge({
  status,
  overdue = false,
}: {
  status:
    "DRAFT" | "PENDING" | "PARTIALLY_PAID" | "PAID" | "OVERDUE" | "CANCELLED";
  overdue?: boolean;
}) {
  const key =
    status === "OVERDUE" ||
    (overdue && (status === "PENDING" || status === "PARTIALLY_PAID"))
      ? "OVERDUE"
      : status;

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
