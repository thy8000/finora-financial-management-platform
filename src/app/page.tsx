import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Check,
  FileText,
  Layers3,
  Landmark,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
} from "lucide-react";

import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { DashboardPreview } from "@/components/shared/dashboard-preview";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Feature = {
  icon: LucideIcon;
  title: string;
  description: string;
};

const features: Feature[] = [
  {
    icon: Wallet,
    title: "Contas e saldos",
    description:
      "Acompanhe conta corrente, caixa, poupança e investimentos com saldo conciliável e histórico de movimentações.",
  },
  {
    icon: Landmark,
    title: "Receitas e despesas",
    description:
      "Registre lançamentos com vencimento, status e categoria. Separe o que já aconteceu do que ainda está previsto.",
  },
  {
    icon: FileText,
    title: "Cobranças e pagamentos",
    description:
      "Emita cobranças com itens, desconto e vencimento. Receba de forma total ou parcial sem duplicar receita.",
  },
  {
    icon: Users,
    title: "Clientes organizados",
    description:
      "Centralize contatos, documentos e o histórico financeiro de cada cliente em uma visão única.",
  },
  {
    icon: BarChart3,
    title: "Relatórios que explicam",
    description:
      "Fluxo de caixa realizado e previsto, despesas por categoria e receitas por cliente, com exportação em CSV.",
  },
  {
    icon: ShieldCheck,
    title: "Isolamento por organização",
    description:
      "Multi-tenancy com autorização no servidor, papéis por membro e auditoria das operações críticas.",
  },
];

const stack = [
  "Next.js 16",
  "React 19",
  "TypeScript",
  "Tailwind CSS 4",
  "shadcn/ui",
  "PostgreSQL",
  "Prisma 7",
  "Auth.js",
  "Zod",
  "Stripe",
  "Vitest",
  "Playwright",
];

const plans = [
  {
    name: "Free",
    price: "R$ 0",
    description: "Para organizar o essencial e validar o fluxo.",
    features: [
      "1 usuário",
      "Até 20 clientes",
      "100 transações por mês",
      "Relatórios básicos",
    ],
    highlighted: false,
  },
  {
    name: "Pro",
    price: "R$ 49",
    description: "Para quem precisa de escala, equipe e exportações.",
    features: [
      "Até 5 usuários",
      "Clientes ilimitados",
      "Transações ilimitadas",
      "Relatórios avançados e PDF",
    ],
    highlighted: true,
  },
];

export default function Home() {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />

      <main className="flex-1">
        <section className="relative overflow-hidden border-b border-border/70">
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-primary/5 blur-3xl"
            aria-hidden="true"
          />
          <div className="relative mx-auto grid w-full max-w-6xl items-center gap-14 px-4 py-16 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:py-24">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                <Sparkles className="size-3.5" aria-hidden="true" />
                Em desenvolvimento · Fase 1
              </span>

              <h1 className="mt-6 text-4xl font-semibold tracking-tight text-balance sm:text-5xl lg:text-6xl">
                Clareza financeira para o seu negócio, sem planilhas.
              </h1>

              <p className="mt-5 max-w-xl text-base text-pretty text-muted-foreground sm:text-lg">
                O Finora centraliza receitas, despesas, clientes e cobranças em
                uma plataforma feita para pequenas empresas e prestadores de
                serviços.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link
                  href="/register"
                  className={cn(
                    buttonVariants({ size: "lg" }),
                    "h-11 gap-2 px-5",
                  )}
                >
                  Criar conta grátis
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
                <a
                  href="#recursos"
                  className={cn(
                    buttonVariants({ variant: "outline", size: "lg" }),
                    "h-11 gap-2 px-5",
                  )}
                >
                  Conhecer os recursos
                </a>
              </div>

              <p className="mt-4 text-xs text-muted-foreground">
                Sem cartão de crédito. Dados fictícios na demonstração.
              </p>
            </div>

            <DashboardPreview />
          </div>
        </section>

        <section
          id="recursos"
          className="mx-auto w-full max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6 lg:py-24"
        >
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-primary">Recursos</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
              O essencial para controlar o dinheiro do negócio
            </h2>
            <p className="mt-4 text-muted-foreground">
              Sem excesso de módulos. Cada funcionalidade resolve uma parte
              concreta da rotina financeira de uma pequena empresa.
            </p>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => (
              <article
                key={feature.title}
                className="rounded-2xl border border-border/80 bg-card p-6 shadow-sm transition-colors hover:border-primary/30"
              >
                <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <feature.icon className="size-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 font-medium">{feature.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {feature.description}
                </p>
              </article>
            ))}
          </div>
        </section>

        <section className="border-y border-border/70 bg-muted/30">
          <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:items-center lg:py-20">
            <div>
              <p className="text-sm font-medium text-primary">Como funciona</p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
                Da movimentação ao relatório, em um fluxo só
              </h2>
              <p className="mt-4 text-muted-foreground">
                O Finora foi desenhado para que o lançamento alimente o saldo, o
                saldo alimente o indicador e o indicador ajude a decidir.
              </p>
            </div>

            <ol className="space-y-4">
              {[
                {
                  step: "01",
                  title: "Registre a movimentação",
                  description:
                    "Receita ou despesa, com conta, categoria, vencimento e status.",
                },
                {
                  step: "02",
                  title: "Acompanhe o realizado e o previsto",
                  description:
                    "Lançamentos pendentes não alteram o saldo realizado. Você vê os dois cenários.",
                },
                {
                  step: "03",
                  title: "Decida com relatórios",
                  description:
                    "Resultado do período, despesas por categoria e receitas por cliente.",
                },
              ].map((item) => (
                <li
                  key={item.step}
                  className="flex gap-4 rounded-xl border border-border/80 bg-background p-4"
                >
                  <span className="font-mono text-sm font-medium text-primary">
                    {item.step}
                  </span>
                  <div>
                    <p className="font-medium">{item.title}</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {item.description}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section
          id="planos"
          className="mx-auto w-full max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6 lg:py-24"
        >
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-medium text-primary">Planos</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
              Comece simples, cresça quando precisar
            </h2>
            <p className="mt-4 text-muted-foreground">
              Limites configuráveis e validados no servidor. A cobrança será
              ativada na fase de assinaturas.
            </p>
          </div>

          <div className="mx-auto mt-10 grid max-w-4xl gap-5 sm:grid-cols-2">
            {plans.map((plan) => (
              <article
                key={plan.name}
                className={cn(
                  "relative flex flex-col rounded-2xl border bg-card p-6 shadow-sm",
                  plan.highlighted
                    ? "border-primary/40 ring-1 ring-primary/20"
                    : "border-border/80",
                )}
              >
                {plan.highlighted ? (
                  <span className="absolute -top-3 left-6 rounded-full bg-primary px-3 py-1 text-xs font-medium text-primary-foreground">
                    Mais popular
                  </span>
                ) : null}

                <h3 className="font-medium">{plan.name}</h3>
                <p className="mt-3 flex items-baseline gap-1">
                  <span className="text-3xl font-semibold tracking-tight">
                    {plan.price}
                  </span>
                  <span className="text-sm text-muted-foreground">/mês</span>
                </p>
                <p className="mt-2 text-sm text-muted-foreground">
                  {plan.description}
                </p>

                <ul className="mt-6 space-y-2.5 text-sm">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-center gap-2">
                      <Check
                        className="size-4 shrink-0 text-primary"
                        aria-hidden="true"
                      />
                      {feature}
                    </li>
                  ))}
                </ul>

                <Link
                  href="/register"
                  className={cn(
                    buttonVariants({
                      variant: plan.highlighted ? "default" : "outline",
                      size: "lg",
                    }),
                    "mt-8 h-10 w-full",
                  )}
                >
                  Começar
                </Link>
              </article>
            ))}
          </div>
        </section>

        <section
          id="stack"
          className="scroll-mt-20 border-t border-border/70 bg-muted/30"
        >
          <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6">
            <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
              <div className="max-w-xl">
                <p className="flex items-center gap-2 text-sm font-medium text-primary">
                  <Layers3 className="size-4" aria-hidden="true" />
                  Stack técnica
                </p>
                <h2 className="mt-2 text-2xl font-semibold tracking-tight">
                  Construído como um sistema real, não como um protótipo
                </h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  Monolito modular, tipagem estrita, migrations versionadas,
                  testes automatizados e isolamento multi-tenant.
                </p>
              </div>

              <ul className="flex max-w-md flex-wrap gap-2">
                {stack.map((item) => (
                  <li
                    key={item}
                    className="rounded-full border border-border/80 bg-background px-3 py-1 text-xs text-muted-foreground"
                  >
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
          <div className="overflow-hidden rounded-3xl bg-primary px-6 py-12 text-center text-primary-foreground sm:px-12">
            <h2 className="mx-auto max-w-2xl text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
              Menos planilha, mais decisão.
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm text-primary-foreground/80 sm:text-base">
              Crie sua conta e acompanhe a evolução do Finora enquanto as
              próximas fases são implementadas.
            </p>
            <Link
              href="/register"
              className={cn(
                buttonVariants({ variant: "secondary", size: "lg" }),
                "mt-7 h-11 gap-2 px-5",
              )}
            >
              Criar conta
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
