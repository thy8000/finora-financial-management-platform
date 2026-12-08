import { redirect } from "next/navigation";
import { Building2 } from "lucide-react";

import { FinoraLogo } from "@/components/shared/finora-logo";
import { CreateOrganizationForm } from "@/features/organizations/components/create-organization-form";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export default async function OnboardingPage() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login?next=/onboarding");
  }

  const existingMembership = await prisma.membership.findFirst({
    where: {
      userId: session.user.id,
      organization: { archivedAt: null },
    },
    select: { id: true },
  });

  if (existingMembership) {
    redirect("/dashboard");
  }

  return (
    <main className="flex min-h-dvh flex-col bg-muted/30">
      <header className="border-b border-border/70 bg-background">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center px-4 sm:px-6">
          <FinoraLogo />
        </div>
      </header>

      <div className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-border/80 bg-card p-8 shadow-sm">
          <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Building2 className="size-5" aria-hidden="true" />
          </span>

          <h1 className="mt-5 text-2xl font-semibold tracking-tight">
            Crie sua organização
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            A organização é o espaço onde ficam suas contas, transações,
            clientes e cobranças. Você poderá convidar sua equipe depois.
          </p>

          <div className="mt-6">
            <CreateOrganizationForm />
          </div>
        </div>
      </div>
    </main>
  );
}
