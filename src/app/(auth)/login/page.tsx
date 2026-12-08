import type { Metadata } from "next";
import { LockKeyhole } from "lucide-react";

import { FormAlert } from "@/components/shared/form-alert";
import { LoginForm } from "@/features/auth/components/login-form";
import type { ActionState } from "@/types/actions";

export const metadata: Metadata = {
  title: "Entrar",
  description: "Acesse sua conta Finora.",
};

type LoginPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function firstValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const registered = firstValue(params.registered) === "1";
  const reset = firstValue(params.reset) === "1";
  const verified = firstValue(params.verified);
  const next = firstValue(params.next);

  let notice: ActionState = { status: "idle" };

  if (registered) {
    notice = {
      status: "success",
      message:
        "Conta criada. Enviamos um link de verificação para o seu e-mail. Faça login para continuar.",
    };
  } else if (reset) {
    notice = {
      status: "success",
      message: "Senha redefinida. Entre com a nova senha.",
    };
  } else if (verified === "1") {
    notice = {
      status: "success",
      message: "E-mail verificado com sucesso.",
    };
  } else if (verified === "0") {
    notice = {
      status: "error",
      message: "O link de verificação é inválido ou expirou.",
    };
  } else if (firstValue(params.revoked) === "1") {
    notice = {
      status: "success",
      message: "Todas as sessões foram encerradas. Entre novamente.",
    };
  } else if (params.error) {
    notice = {
      status: "error",
      message: "Não foi possível autenticar. Tente novamente.",
    };
  }

  return (
    <div className="w-full max-w-md rounded-2xl border border-border/80 bg-card p-8 shadow-sm">
      <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
        <LockKeyhole className="size-5" aria-hidden="true" />
      </span>

      <h1 className="mt-5 text-2xl font-semibold tracking-tight">
        Entrar no Finora
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Acesse sua organização e continue de onde parou.
      </p>

      <div className="mt-6 space-y-4">
        {notice.status !== "idle" ? <FormAlert state={notice} /> : null}
        <LoginForm next={next} />
      </div>
    </div>
  );
}
