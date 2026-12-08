"use client";

import { LogOut } from "lucide-react";

import { SubmitButton } from "@/components/shared/submit-button";
import { revokeAllSessionsAction } from "@/features/auth/actions";

export function RevokeSessionsForm() {
  return (
    <form
      action={revokeAllSessionsAction}
      onSubmit={(event) => {
        if (
          !window.confirm(
            "Encerrar todas as sessões? Você precisará entrar novamente em todos os dispositivos.",
          )
        ) {
          event.preventDefault();
        }
      }}
    >
      <SubmitButton
        variant="destructive"
        size="lg"
        className="h-10 gap-2"
        pendingLabel="Encerrando..."
      >
        <LogOut className="size-4" aria-hidden="true" />
        Encerrar todas as sessões
      </SubmitButton>
    </form>
  );
}
