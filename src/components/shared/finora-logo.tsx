import { Wallet } from "lucide-react";
import { cn } from "cn";

export function FinoraLogo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
        <Wallet className="size-4" aria-hidden="true" />
      </span>
      <span className="text-lg font-semibold tracking-tight">Finora</span>
    </span>
  );
}
