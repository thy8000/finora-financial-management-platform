import type { Metadata } from "next";
import Link from "next/link";
import { KeyRound } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { ResetPasswordForm } from "@/features/auth/components/reset-password-form";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Redefinir senha",
  description: "Crie uma nova senha para sua conta Finora.",
};

type ResetPasswordPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function ResetPasswordPage({
  searchParams,
}: ResetPasswordPageProps) {
  const params = await searchParams;
  const token = Array.isArray(params.token) ? params.token[0] : params.token;

  return (
    <div className="w-full max-w-md rounded-2xl border border-border/80 bg-card p-8 shadow-sm">
      <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
        <KeyRound className="size-5" aria-hidden="true" />
      </span>

      <h1 className="mt-5 text-2xl font-semibold tracking-tight">
        Criar nova senha
      </h1>

      {token ? (
        <>
          <p className="mt-2 text-sm text-muted-foreground">
            Escolha uma senha forte. O link só pode ser usado uma vez.
          </p>
          <div className="mt-6">
            <ResetPasswordForm token={token} />
          </div>
        </>
      ) : (
        <>
          <p className="mt-2 text-sm text-muted-foreground">
            Este link é inválido ou expirou. Solicite uma nova recuperação de
            senha.
          </p>
          <Link
            href="/forgot-password"
            className={cn(
              buttonVariants({ variant: "outline", size: "lg" }),
              "mt-6 h-10 w-full",
            )}
          >
            Solicitar novo link
          </Link>
        </>
      )}
    </div>
  );
}
