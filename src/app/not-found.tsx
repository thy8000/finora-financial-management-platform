import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { FinoraLogo } from "@/components/shared/finora-logo";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 px-4 text-center">
      <FinoraLogo />
      <div>
        <p className="font-mono text-sm text-primary">404</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">
          Página não encontrada
        </h1>
        <p className="mt-2 max-w-sm text-sm text-muted-foreground">
          O endereço acessado não existe ou ainda não foi implementado.
        </p>
      </div>
      <Link
        href="/"
        className={cn(buttonVariants({ variant: "outline" }), "gap-2")}
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Voltar ao início
      </Link>
    </main>
  );
}
