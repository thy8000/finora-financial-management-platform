import type { Metadata } from "next";
import { UserPlus } from "lucide-react";

import { RegisterForm } from "@/features/auth/components/register-form";

export const metadata: Metadata = {
  title: "Criar conta",
  description: "Crie sua conta Finora.",
};

type RegisterPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function RegisterPage({
  searchParams,
}: RegisterPageProps) {
  const params = await searchParams;
  const email = Array.isArray(params.email) ? params.email[0] : params.email;

  return (
    <div className="w-full max-w-lg rounded-2xl border border-border/80 bg-card p-8 shadow-sm">
      <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
        <UserPlus className="size-5" aria-hidden="true" />
      </span>

      <h1 className="mt-5 text-2xl font-semibold tracking-tight">
        Criar conta no Finora
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Comece a organizar as finanças do seu negócio em poucos minutos.
      </p>

      <div className="mt-6">
        <RegisterForm defaultEmail={email} />
      </div>
    </div>
  );
}
