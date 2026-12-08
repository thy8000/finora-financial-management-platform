import type { Metadata } from "next";
import { KeyRound } from "lucide-react";

import { ForgotPasswordForm } from "@/features/auth/components/forgot-password-form";

export const metadata: Metadata = {
  title: "Recuperar senha",
  description: "Recupere o acesso à sua conta Finora.",
};

export default function ForgotPasswordPage() {
  return (
    <div className="w-full max-w-md rounded-2xl border border-border/80 bg-card p-8 shadow-sm">
      <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
        <KeyRound className="size-5" aria-hidden="true" />
      </span>

      <h1 className="mt-5 text-2xl font-semibold tracking-tight">
        Recuperar senha
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Informe seu e-mail. Se ele estiver cadastrado, enviaremos um link para
        criar uma nova senha.
      </p>

      <div className="mt-6">
        <ForgotPasswordForm />
      </div>
    </div>
  );
}
