import { Loader2 } from "lucide-react";

export default function AuthLoading() {
  return (
    <div className="flex w-full max-w-md items-center justify-center gap-2 rounded-2xl border border-border/80 bg-card p-8 text-sm text-muted-foreground shadow-sm">
      <Loader2 className="size-4 animate-spin" aria-hidden="true" />
      Carregando...
    </div>
  );
}
