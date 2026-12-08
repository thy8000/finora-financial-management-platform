import Link from "next/link";
import type { ReactNode } from "react";

import { FinoraLogo } from "@/components/shared/finora-logo";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-muted/30">
      <header className="border-b border-border/70 bg-background">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center px-4 sm:px-6">
          <Link
            href="/"
            className="rounded-md focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            aria-label="Finora — página inicial"
          >
            <FinoraLogo />
          </Link>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-12">
        {children}
      </main>

      <footer className="border-t border-border/70 bg-background">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-4 text-xs text-muted-foreground sm:px-6">
          <p>© {new Date().getFullYear()} Finora</p>
          <Link href="/" className="hover:text-foreground">
            Voltar ao início
          </Link>
        </div>
      </footer>
    </div>
  );
}
