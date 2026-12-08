import { Mail, UserPlus, Users } from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { InvitationActions } from "@/features/organizations/components/invitation-actions";
import { InviteMemberForm } from "@/features/organizations/components/invite-member-form";
import { MemberRoleForm } from "@/features/organizations/components/member-role-form";
import { RemoveMemberButton } from "@/features/organizations/components/remove-member-button";
import { TransferOwnershipForm } from "@/features/organizations/components/transfer-ownership-form";
import { formatDate } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { cn } from "@/lib/utils";
import { requireActiveOrganization } from "@/server/organizations/active";
import { can } from "@/server/permissions";

const ROLE_LABELS = {
  OWNER: "Proprietário",
  ADMIN: "Administrador",
  MEMBER: "Membro",
} as const;

const ROLE_CLASSES = {
  OWNER: "border-primary/30 bg-primary/10 text-primary",
  ADMIN:
    "border-blue-300/50 bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300",
  MEMBER: "border-border bg-muted text-muted-foreground",
} as const;

export default async function MembersSettingsPage() {
  const { organization, membership, user } = await requireActiveOrganization();

  await prisma.invitation.updateMany({
    where: {
      organizationId: organization.id,
      status: "PENDING",
      expiresAt: { lte: new Date() },
    },
    data: { status: "EXPIRED" },
  });

  const [members, invitations] = await Promise.all([
    prisma.membership.findMany({
      where: { organizationId: organization.id },
      include: {
        user: {
          select: { id: true, name: true, email: true, image: true },
        },
      },
      orderBy: { createdAt: "asc" },
    }),
    prisma.invitation.findMany({
      where: {
        organizationId: organization.id,
        status: { in: ["PENDING", "EXPIRED"] },
      },
      select: {
        id: true,
        email: true,
        role: true,
        status: true,
        expiresAt: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const canInvite = can(membership.role, "members:invite");
  const canManage = can(membership.role, "members:manage");
  const canInviteAdmin = membership.role === "OWNER";
  const transferTargets = members
    .filter((member) => member.id !== membership.id)
    .map((member) => ({
      id: member.id,
      name: member.user.name,
      email: member.user.email,
    }));

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <p className="text-sm text-muted-foreground">Configurações</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">Membros</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Gerencie quem participa de {organization.name} e qual papel cada
          pessoa exerce.
        </p>
      </div>

      {canInvite ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <UserPlus className="size-4 text-primary" aria-hidden="true" />
              Convidar membro
            </CardTitle>
            <CardDescription>
              O convidado precisa criar uma conta com o mesmo e-mail para
              aceitar.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <InviteMemberForm canInviteAdmin={canInviteAdmin} />
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Users className="size-4 text-primary" aria-hidden="true" />
            Equipe ({members.length})
          </CardTitle>
          <CardDescription>
            {canManage
              ? "Como proprietário, você pode alterar papéis, remover membros e transferir a propriedade."
              : "Apenas o proprietário pode alterar papéis e remover membros."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="divide-y divide-border/60">
            {members.map((member) => {
              const isCurrentUser = member.userId === user.id;

              return (
                <li
                  key={member.id}
                  className="flex flex-col gap-3 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {member.user.name ?? "Sem nome"}
                      {isCurrentUser ? (
                        <span className="ml-2 text-xs font-normal text-muted-foreground">
                          (você)
                        </span>
                      ) : null}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {member.user.email}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    {member.role === "OWNER" || !canManage ? (
                      <span
                        className={cn(
                          "rounded-full border px-2.5 py-1 text-xs font-medium",
                          ROLE_CLASSES[member.role],
                        )}
                      >
                        {ROLE_LABELS[member.role]}
                      </span>
                    ) : (
                      <>
                        <MemberRoleForm
                          membershipId={member.id}
                          currentRole={member.role}
                        />
                        <RemoveMemberButton
                          membershipId={member.id}
                          memberEmail={member.user.email}
                        />
                      </>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </CardContent>
      </Card>

      {invitations.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Mail className="size-4 text-primary" aria-hidden="true" />
              Convites ({invitations.length})
            </CardTitle>
            <CardDescription>
              Convites pendentes ou expirados. Reenviar gera um novo link.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="divide-y divide-border/60">
              {invitations.map((invitation) => (
                <li
                  key={invitation.id}
                  className="flex flex-col gap-3 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm">{invitation.email}</p>
                    <p className="text-xs text-muted-foreground">
                      {invitation.status === "EXPIRED"
                        ? `Expirou em ${formatDate(invitation.expiresAt)}`
                        : `Expira em ${formatDate(invitation.expiresAt)}`}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <span
                      className={cn(
                        "w-fit rounded-full border px-2.5 py-1 text-xs font-medium",
                        ROLE_CLASSES[invitation.role],
                      )}
                    >
                      {ROLE_LABELS[invitation.role]}
                    </span>
                    {canInvite ? (
                      <InvitationActions invitationId={invitation.id} />
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ) : null}

      {canManage ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Transferir propriedade</CardTitle>
            <CardDescription>
              O novo proprietário passa a controlar papéis, convites e
              arquivamento. Você se torna administrador.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <TransferOwnershipForm members={transferTargets} />
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
