"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Dashboard error", error);
  }, [error]);

  return (
    <div className="mx-auto max-w-lg rounded-2xl border border-border bg-card p-8 text-center shadow-sm">
      <span className="mx-auto flex size-10 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
        <AlertTriangle className="size-5" aria-hidden="true" />
      </span>
      <h1 className="mt-5 text-xl font-semibold tracking-tight">
        Erro ao carregar esta área
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Tente novamente. Se o problema persistir, verifique os logs da
        aplicação.
      </p>
      <Button
        type="button"
        size="lg"
        className="mt-6 h-10 gap-2"
        onClick={reset}
      >
        <RotateCcw className="size-4" aria-hidden="true" />
        Tentar novamente
      </Button>
    </div>
  );
}
