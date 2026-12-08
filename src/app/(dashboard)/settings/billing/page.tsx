import Link from "next/link";
import { CheckCircle2, CreditCard, Gauge, ShieldCheck } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FormAlert } from "@/components/shared/form-alert";
import {
  CheckoutButton,
  PortalButton,
} from "@/features/subscriptions/components/billing-buttons";
import {
  PLAN_LIMITS,
  PLAN_LABELS,
  formatLimit,
} from "@/features/subscriptions/plans";
import { getBillingOverview } from "@/features/subscriptions/services";
import { formatDate } from "@/lib/format";
import { isStripeConfigured } from "@/lib/stripe";
import { cn } from "@/lib/utils";
import { requireActiveOrganization } from "@/server/organizations/active";
import { can } from "@/server/permissions";
import type { ActionState } from "@/types/actions";

type BillingPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const STATUS_LABELS: Record<string, string> = {
  ACTIVE: "Ativa",
  TRIALING: "Em teste",
  PAST_DUE: "Pagamento atrasado",
  CANCELED: "Cancelada",
  INCOMPLETE: "Incompleta",
  INCOMPLETE_EXPIRED: "Incompleta/expirada",
  UNPAID: "Não paga",
  PAUSED: "Pausada",
};

function firstValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function BillingPage({ searchParams }: BillingPageProps) {
  const { organization, membership } = await requireActiveOrganization();
  const overview = await getBillingOverview(organization.id);
  const canManage = can(membership.role, "billing:manage");
  const stripeConfigured = isStripeConfigured();
  const params = await searchParams;
  const checkout = firstValue(params.checkout);

  let notice: ActionState = { status: "idle" };

  if (checkout === "success") {
    notice = {
      status: "success",
      message:
        "Checkout concluído. Aguardando a confirmação do Stripe via webhook; atualize a página em alguns segundos.",
    };
  } else if (checkout === "cancel") {
    notice = {
      status: "error",
      message: "Checkout cancelado. Nenhuma cobrança foi realizada.",
    };
  }

  const isPro = overview.plan === "PRO";
  const limits = PLAN_LIMITS[overview.plan];
  const usage = overview.usage;

  const usageRows = [
    {
      label: "Membros",
      used: usage.members,
      limit: limits.members,
    },
    {
      label: "Clientes ativos",
      used: usage.customers,
      limit: limits.customers,
    },
    {
      label: "Transações no mês",
      used: usage.transactions,
      limit: limits.transactionsPerMonth,
    },
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <p className="text-sm text-muted-foreground">Configurações</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">
          Assinatura
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Plano, limites de uso e cobrança do Finora.
        </p>
      </div>

      {notice.status !== "idle" ? <FormAlert state={notice} /> : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardDescription>Plano atual</CardDescription>
            <div className="flex items-center gap-2">
              <CardTitle className="text-2xl">
                {PLAN_LABELS[overview.plan]}
              </CardTitle>
              {isPro ? (
                <span className="rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
                  {overview.subscription?.stripeSubscriptionId
                    ? "Stripe"
                    : "Demonstração"}
                </span>
              ) : null}
            </div>
            <p className="text-xs text-muted-foreground">
              {overview.subscription
                ? (STATUS_LABELS[overview.subscription.status] ??
                  overview.subscription.status)
                : "Sem assinatura registrada"}
              {overview.subscription?.currentPeriodEnd
                ? ` · renova em ${formatDate(overview.subscription.currentPeriodEnd)}`
                : ""}
            </p>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p className="text-muted-foreground">
              {isPro
                ? "Relatórios avançados, PDF e limites ampliados."
                : "Recursos básicos para começar. Faça upgrade para liberar relatórios avançados e PDF."}
            </p>
            {!isPro ? (
              <Link
                href="#planos"
                className={cn(
                  buttonVariants({ variant: "outline", size: "sm" }),
                )}
              >
                Comparar planos
              </Link>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Gauge className="size-4 text-primary" aria-hidden="true" />
              Uso do plano
            </CardTitle>
            <CardDescription>
              Limites validados no servidor em cada operação.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {usageRows.map((row) => (
              <div key={row.label} className="space-y-1">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">{row.label}</span>
                  <span>
                    {row.used} / {formatLimit(row.limit)}
                  </span>
                </div>
                {row.limit !== null ? (
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.round((row.used / row.limit) * 100),
                        )}%`,
                      }}
                    />
                  </div>
                ) : null}
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {canManage ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <CreditCard className="size-4 text-primary" aria-hidden="true" />
              Cobrança
            </CardTitle>
            <CardDescription>
              O upgrade só é liberado após o webhook verificado do Stripe.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {isPro ? (
              <PortalButton
                configured={stripeConfigured}
                hasCustomer={Boolean(overview.subscription?.stripeCustomerId)}
              />
            ) : (
              <CheckoutButton configured={stripeConfigured} />
            )}
            {!stripeConfigured ? (
              <p className="text-xs text-muted-foreground">
                Ambiente sem chaves Stripe: checkout e portal ficam
                indisponíveis.
              </p>
            ) : null}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="pt-4 text-sm text-muted-foreground">
            Apenas o proprietário pode gerenciar a assinatura.
          </CardContent>
        </Card>
      )}

      <Card id="planos">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ShieldCheck className="size-4 text-primary" aria-hidden="true" />
            Comparativo de planos
          </CardTitle>
          <CardDescription>
            Limites configuráveis e centralizados na camada de entitlements.
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs text-muted-foreground">
                <th className="py-2">Recurso</th>
                <th className="py-2">Free</th>
                <th className="py-2">Pro</th>
              </tr>
            </thead>
            <tbody>
              {[
                ["Usuários", "1", "5"],
                ["Clientes", "20", "Ilimitados"],
                ["Transações", "100/mês", "Ilimitadas"],
                ["Relatórios", "Básicos", "Avançados"],
                ["Exportação PDF", "Não", "Sim"],
              ].map(([feature, free, pro]) => (
                <tr key={feature} className="border-b border-border/60">
                  <td className="py-2">{feature}</td>
                  <td className="py-2 text-muted-foreground">{free}</td>
                  <td className="py-2 font-medium">{pro}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {isPro && !overview.subscription?.stripeCustomerId ? (
        <div className="flex items-start gap-2 rounded-xl border border-primary/20 bg-primary/5 p-4 text-sm text-primary">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>
            Esta organização está no Pro de demonstração. Para simular cobrança
            real, conecte um cliente Stripe via checkout em outra organização.
          </p>
        </div>
      ) : null}
    </div>
  );
}
