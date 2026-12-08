import Link from "next/link";
import { ArrowRight, Building2, Layers3, Users, Wallet } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { VerifyEmailBanner } from "@/features/auth/components/verify-email-banner";
import { prisma } from "@/lib/prisma";
import { cn } from "@/lib/utils";
import { requireActiveOrganization } from "@/server/organizations/active";

const ROLE_LABELS = {
  OWNER: "Proprietário",
  ADMIN: "Administrador",
  MEMBER: "Membro",
} as const;

export default async function DashboardPage() {
  const { user, organization, membership } = await requireActiveOrganization();

  const [memberCount, categoryCount] = await Promise.all([
    prisma.membership.count({
      where: { organizationId: organization.id },
    }),
    prisma.category.count({
      where: { organizationId: organization.id, isActive: true },
    }),
  ]);

  const firstName = user.name?.split(" ")[0] ?? "por aqui";

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="space-y-2">
        <p className="text-sm text-muted-foreground">Visão geral</p>
        <h1 className="text-2xl font-semibold tracking-tight">
          Olá, {firstName}.
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Sua organização está configurada. Os módulos financeiros entram nas
          próximas fases, com dados reais e cálculos consistentes.
        </p>
      </div>

      {!user.isEmailVerified && user.email ? (
        <VerifyEmailBanner email={user.email} />
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-3">
              <CardTitle className="text-sm font-medium">Organização</CardTitle>
              <Building2
                className="size-4 text-muted-foreground"
                aria-hidden="true"
              />
            </div>
            <CardDescription>{organization.name}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex justify-between gap-3">
              <span className="text-muted-foreground">Identificador</span>
              <span className="font-mono text-xs">{organization.slug}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-muted-foreground">Seu papel</span>
              <span>{ROLE_LABELS[membership.role]}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-3">
              <CardTitle className="text-sm font-medium">Equipe</CardTitle>
              <Users
                className="size-4 text-muted-foreground"
                aria-hidden="true"
              />
            </div>
            <CardDescription>
              {memberCount} {memberCount === 1 ? "membro" : "membros"} na
              organização
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link
              href="/settings/members"
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "gap-2",
              )}
            >
              Gerenciar membros
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-3">
              <CardTitle className="text-sm font-medium">Categorias</CardTitle>
              <Layers3
                className="size-4 text-muted-foreground"
                aria-hidden="true"
              />
            </div>
            <CardDescription>
              {categoryCount} categorias padrão criadas
            </CardDescription>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Elas serão usadas nas receitas e despesas da Fase 3.
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Wallet className="size-4 text-primary" aria-hidden="true" />
            Próximos módulos
          </CardTitle>
          <CardDescription>
            A base de autenticação, organizações e permissões está pronta. O
            próximo passo é o núcleo financeiro.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="grid gap-3 text-sm sm:grid-cols-2">
            {[
              "Contas financeiras e saldos conciliáveis",
              "Receitas, despesas e vencimentos",
              "Clientes, cobranças e pagamentos parciais",
              "Dashboard com indicadores e relatórios",
            ].map((item) => (
              <li
                key={item}
                className="flex items-center gap-2 rounded-lg border border-border/70 p-3 text-muted-foreground"
              >
                <span className="size-1.5 rounded-full bg-primary" />
                {item}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
