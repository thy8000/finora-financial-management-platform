import { AlertCircle, CheckCircle2 } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { cn } from "@/lib/utils";
import type { ActionState } from "@/types/actions";

export function FormAlert({ state }: { state: ActionState }) {
  if (state.status === "idle" || !state.message) {
    return null;
  }

  const isError = state.status === "error";

  return (
    <Alert
      variant={isError ? "destructive" : "default"}
      className={cn(!isError && "border-primary/30 bg-primary/5 text-primary")}
    >
      {isError ? (
        <AlertCircle aria-hidden="true" />
      ) : (
        <CheckCircle2 aria-hidden="true" />
      )}
      <AlertTitle>
        {isError ? "Não foi possível concluir" : "Tudo certo"}
      </AlertTitle>
      <AlertDescription className={cn(!isError && "text-primary/80")}>
        {state.message}
      </AlertDescription>
    </Alert>
  );
}
