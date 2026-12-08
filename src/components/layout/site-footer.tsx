import Link from "next/link";

import { FinoraLogo } from "@/components/shared/finora-logo";

export function SiteFooter() {
  return (
    <footer className="border-t border-border/70 bg-muted/30">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between">
        <div className="space-y-3">
          <FinoraLogo />
          <p className="max-w-sm text-sm text-muted-foreground">
            Gestão financeira simples para quem precisa tomar decisões com
            clareza, não com planilhas espalhadas.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
          <a href="#recursos" className="hover:text-foreground">
            Recursos
          </a>
          <a href="#planos" className="hover:text-foreground">
            Planos
          </a>
          <Link href="/login" className="hover:text-foreground">
            Entrar
          </Link>
        </div>
      </div>

      <div className="border-t border-border/70">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 py-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>© {new Date().getFullYear()} Finora. Projeto de portfólio.</p>
          <p>Feito com Next.js, TypeScript, Prisma e PostgreSQL.</p>
        </div>
      </div>
    </footer>
  );
}
