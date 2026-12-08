import Link from "next/link";
import Decimal from "decimal.js";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Building2,
  Plus,
  Receipt,
  Tags,
  Users,
  Wallet,
} from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { VerifyEmailBanner } from "@/features/auth/components/verify-email-banner";
import { getAccountsWithBalances } from "@/features/accounts/services";
import { getTransactionSummary } from "@/features/transactions/services";
import { formatCurrency } from "@/lib/format";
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

  const [memberCount, categoryCount, transactionCount, accounts, summary] =
    await Promise.all([
      prisma.membership.count({
        where: { organizationId: organization.id },
      }),
      prisma.category.count({
        where: { organizationId: organization.id, isActive: true },
      }),
      prisma.transaction.count({
        where: {
          organizationId: organization.id,
          status: { not: "CANCELLED" },
        },
      }),
      getAccountsWithBalances(organization.id),
      getTransactionSummary(organization.id, {}),
    ]);

  const activeAccounts = accounts.filter((account) => account.isActive);
  const totalBalance = activeAccounts
    .reduce((total, account) => total.plus(account.balance), new Decimal(0))
    .toFixed(2);
  const firstName = user.name?.split(" ")[0] ?? "por aqui";

  const summaryCards = [
    {
      label: "Saldo consolidado",
      value: totalBalance,
      description: `${activeAccounts.length} contas ativas`,
      icon: Wallet,
      negative: totalBalance.startsWith("-"),
    },
    {
      label: "Receitas realizadas",
      value: summary.realizedIncome,
      description: "Lançamentos pagos",
      icon: ArrowUpRight,
      negative: false,
    },
    {
      label: "Despesas realizadas",
      value: summary.realizedExpense,
      description: "Lançamentos pagos",
      icon: ArrowDownRight,
      negative: false,
    },
    {
      label: "Resultado realizado",
      value: summary.realizedResult,
      description: "Receitas − despesas pagas",
      icon: Receipt,
      negative: summary.realizedResult.startsWith("-"),
    },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="space-y-2">
        <p className="text-sm text-muted-foreground">Visão geral</p>
        <h1 className="text-2xl font-semibold tracking-tight">
          Olá, {firstName}.
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Acompanhe o saldo realizado da {organization.name} e registre novas
          movimentações.
        </p>
      </div>

      {!user.isEmailVerified && user.email ? (
        <VerifyEmailBanner email={user.email} />
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {summaryCards.map((card) => (
          <Card key={card.label}>
            <CardHeader>
              <div className="flex items-center justify-between gap-3">
                <CardDescription>{card.label}</CardDescription>
                <card.icon
                  className="size-4 text-muted-foreground"
                  aria-hidden="true"
                />
              </div>
              <CardTitle
                className={cn("text-xl", card.negative && "text-destructive")}
              >
                {formatCurrency(card.value)}
              </CardTitle>
              <p className="text-xs text-muted-foreground">
                {card.description}
              </p>
            </CardHeader>
          </Card>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        <Link
          href="/transactions/new"
          className={cn(buttonVariants({ size: "lg" }), "h-10 gap-2")}
        >
          <Plus className="size-4" aria-hidden="true" />
          Nova transação
        </Link>
        <Link
          href="/accounts/new"
          className={cn(
            buttonVariants({ variant: "outline", size: "lg" }),
            "h-10 gap-2",
          )}
        >
          <Wallet className="size-4" aria-hidden="true" />
          Nova conta
        </Link>
        <Link
          href="/categories/new"
          className={cn(
            buttonVariants({ variant: "outline", size: "lg" }),
            "h-10 gap-2",
          )}
        >
          <Tags className="size-4" aria-hidden="true" />
          Nova categoria
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Building2 className="size-4 text-primary" aria-hidden="true" />
              Organização
            </CardTitle>
            <CardDescription>{organization.name}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex justify-between gap-3">
              <span className="text-muted-foreground">Seu papel</span>
              <span>{ROLE_LABELS[membership.role]}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-muted-foreground">Equipe</span>
              <span>
                {memberCount} {memberCount === 1 ? "membro" : "membros"}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-muted-foreground">Categorias ativas</span>
              <span>{categoryCount}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-muted-foreground">Transações ativas</span>
              <span>{transactionCount}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Receipt className="size-4 text-primary" aria-hidden="true" />
              Próximos módulos
            </CardTitle>
            <CardDescription>
              O núcleo financeiro está pronto. As próximas fases ampliam o fluxo
              comercial e os relatórios.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li className="flex items-center gap-2">
                <span className="size-1.5 rounded-full bg-primary" />
                Clientes, cobranças e pagamentos parciais
              </li>
              <li className="flex items-center gap-2">
                <span className="size-1.5 rounded-full bg-primary" />
                Dashboard com gráficos e relatórios
              </li>
              <li className="flex items-center gap-2">
                <span className="size-1.5 rounded-full bg-primary" />
                Stripe, planos e limites
              </li>
            </ul>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Users className="size-4 text-primary" aria-hidden="true" />
            Atalhos
          </CardTitle>
          <CardDescription>
            Acesse rapidamente as áreas financeiras da organização.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Link
            href="/transactions"
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "gap-2",
            )}
          >
            Ver transações
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
          <Link
            href="/accounts"
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "gap-2",
            )}
          >
            Ver contas
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
          <Link
            href="/categories"
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "gap-2",
            )}
          >
            Ver categorias
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
          <Link
            href="/settings/members"
            className={cn(
              buttonVariants({ variant: "ghost", size: "sm" }),
              "gap-2",
            )}
          >
            Gerenciar membros
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
