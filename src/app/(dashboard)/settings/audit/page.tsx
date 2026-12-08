import { ScrollText } from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatDateTime } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { requireActiveOrganization } from "@/server/organizations/active";
import { can } from "@/server/permissions";

const ACTION_LABELS: Record<string, string> = {
  "organization.create": "Organização criada",
  "organization.update": "Dados da organização atualizados",
  "organization.archive": "Organização arquivada",
  "member.invite": "Convite enviado",
  "member.role.update": "Papel alterado",
  "member.remove": "Membro removido",
  "member.ownership.transfer": "Propriedade transferida",
  "member.invitation.accept": "Convite aceito",
  "member.invitation.revoke": "Convite cancelado",
  "member.invitation.resend": "Convite reenviado",
  "auth.sessions.revoke": "Sessões encerradas",
  "account.create": "Conta criada",
  "account.update": "Conta atualizada",
  "account.archive": "Conta arquivada",
  "account.reactivate": "Conta reativada",
  "category.create": "Categoria criada",
  "category.update": "Categoria atualizada",
  "category.archive": "Categoria arquivada",
  "category.reactivate": "Categoria reativada",
  "transaction.create": "Transação criada",
  "transaction.update": "Transação atualizada",
  "transaction.pay": "Transação marcada como paga",
  "transaction.cancel": "Transação cancelada",
  "customer.create": "Cliente criado",
  "customer.update": "Cliente atualizado",
  "customer.archive": "Cliente arquivado",
  "customer.reactivate": "Cliente reativado",
  "invoice.create": "Cobrança criada",
  "invoice.pay": "Cobrança recebida",
  "invoice.cancel": "Cobrança cancelada",
  "payment.create": "Pagamento registrado",
  "subscription.sync": "Assinatura sincronizada",
};

export default async function AuditSettingsPage() {
  const { organization, membership } = await requireActiveOrganization();

  if (!can(membership.role, "organization:update")) {
    return (
      <div className="mx-auto max-w-3xl">
        <Card>
          <CardHeader>
            <CardTitle>Auditoria</CardTitle>
            <CardDescription>
              Seu papel não permite visualizar o histórico de auditoria.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  const logs = await prisma.auditLog.findMany({
    where: { organizationId: organization.id },
    select: {
      id: true,
      action: true,
      entity: true,
      entityId: true,
      metadata: true,
      createdAt: true,
      user: { select: { name: true, email: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <p className="text-sm text-muted-foreground">Configurações</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">
          Auditoria
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Últimas 100 ações relevantes registradas em {organization.name}.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ScrollText className="size-4 text-primary" aria-hidden="true" />
            Histórico
          </CardTitle>
          <CardDescription>
            Operações de organização, membros, convites e segurança.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {logs.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Nenhuma ação registrada ainda.
            </p>
          ) : (
            <ul className="divide-y divide-border/60">
              {logs.map((log) => (
                <li
                  key={log.id}
                  className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0"
                >
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-sm font-medium">
                      {ACTION_LABELS[log.action] ?? log.action}
                    </p>
                    <time
                      className="text-xs text-muted-foreground"
                      dateTime={log.createdAt.toISOString()}
                    >
                      {formatDateTime(log.createdAt)}
                    </time>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {log.user?.name ?? log.user?.email ?? "Sistema"} ·{" "}
                    {log.entity}
                    {log.entityId ? ` · ${log.entityId.slice(0, 8)}` : ""}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
