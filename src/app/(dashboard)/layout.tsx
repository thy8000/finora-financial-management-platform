import Link from "next/link";
import {
  BarChart3,
  Building2,
  FileText,
  LayoutDashboard,
  LogOut,
  Receipt,
  ScrollText,
  ShieldCheck,
  Tags,
  UserRound,
  Users,
  Wallet,
} from "lucide-react";

import { FinoraLogo } from "@/components/shared/finora-logo";
import { SubmitButton } from "@/components/shared/submit-button";
import { logoutAction } from "@/features/auth/actions";
import { switchOrganizationAction } from "@/features/organizations/actions";
import { requireActiveOrganization } from "@/server/organizations/active";

const activeNavigation = [
  { label: "Visão geral", href: "/dashboard", icon: LayoutDashboard },
  { label: "Transações", href: "/transactions", icon: Receipt },
  { label: "Contas", href: "/accounts", icon: Wallet },
  { label: "Categorias", href: "/categories", icon: Tags },
  { label: "Clientes", href: "/customers", icon: UserRound },
  { label: "Cobranças", href: "/invoices", icon: FileText },
  { label: "Organização", href: "/settings/organization", icon: Building2 },
  { label: "Membros", href: "/settings/members", icon: Users },
  { label: "Segurança", href: "/settings/security", icon: ShieldCheck },
  { label: "Auditoria", href: "/settings/audit", icon: ScrollText },
];

const futureNavigation = [{ label: "Relatórios", icon: BarChart3 }];

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, organization, memberships } = await requireActiveOrganization();

  return (
    <div className="min-h-dvh bg-muted/20 lg:grid lg:grid-cols-[260px_1fr]">
      <aside className="flex flex-col border-b border-border/70 bg-card lg:min-h-dvh lg:border-r lg:border-b-0">
        <div className="flex h-16 items-center px-4">
          <Link href="/dashboard" aria-label="Finora — visão geral">
            <FinoraLogo />
          </Link>
        </div>

        <div className="border-t border-border/70 p-3">
          <form action={switchOrganizationAction} className="flex gap-2">
            <select
              name="organizationId"
              defaultValue={organization.id}
              aria-label="Organização ativa"
              className="h-8 min-w-0 flex-1 rounded-lg border border-input bg-transparent px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
            >
              {memberships.map((item) => (
                <option key={item.organizationId} value={item.organizationId}>
                  {item.organization.name}
                </option>
              ))}
            </select>
            <SubmitButton variant="outline" size="sm" pendingLabel="...">
              Trocar
            </SubmitButton>
          </form>
        </div>

        <nav
          className="flex gap-1 overflow-x-auto px-2 pb-3 lg:flex-col lg:overflow-visible"
          aria-label="Navegação da organização"
        >
          {activeNavigation.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <item.icon className="size-4" aria-hidden="true" />
              {item.label}
            </Link>
          ))}

          {futureNavigation.map((item) => (
            <span
              key={item.label}
              className="flex shrink-0 cursor-not-allowed items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted-foreground/50"
              title="Disponível nas próximas fases"
            >
              <item.icon className="size-4" aria-hidden="true" />
              {item.label}
              <span className="ml-auto hidden rounded-full border border-border px-1.5 py-0.5 text-[10px] lg:inline">
                em breve
              </span>
            </span>
          ))}
        </nav>

        <div className="mt-auto hidden border-t border-border/70 p-4 lg:block">
          <p className="truncate text-xs font-medium">
            {user.name ?? "Usuário"}
          </p>
          <p className="truncate text-xs text-muted-foreground">{user.email}</p>
          <form action={logoutAction} className="mt-3">
            <SubmitButton
              variant="ghost"
              size="sm"
              className="h-8 w-full justify-start px-2 text-muted-foreground"
              pendingLabel="Saindo..."
            >
              <LogOut className="size-4" aria-hidden="true" />
              Sair
            </SubmitButton>
          </form>
        </div>
      </aside>

      <div className="flex min-h-dvh flex-col">
        <header className="flex h-14 items-center justify-between gap-3 border-b border-border/70 bg-background px-4 lg:px-8">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{organization.name}</p>
            <p className="truncate text-xs text-muted-foreground">
              {organization.slug}
            </p>
          </div>
          <div className="flex items-center gap-2 lg:hidden">
            <form action={logoutAction}>
              <SubmitButton variant="ghost" size="sm" pendingLabel="Saindo...">
                <LogOut className="size-4" aria-hidden="true" />
                Sair
              </SubmitButton>
            </form>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
