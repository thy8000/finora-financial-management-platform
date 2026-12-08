import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertCircle, MailOpen } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { AcceptInvitationForm } from "@/features/organizations/components/accept-invitation-form";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { hashToken } from "@/lib/tokens";
import { cn } from "@/lib/utils";

const ROLE_LABELS = {
  OWNER: "Proprietário",
  ADMIN: "Administrador",
  MEMBER: "Membro",
} as const;

type InvitationPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function InvalidInvitation({ message }: { message: string }) {
  return (
    <div className="w-full max-w-md rounded-2xl border border-border/80 bg-card p-8 shadow-sm">
      <span className="flex size-10 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
        <AlertCircle className="size-5" aria-hidden="true" />
      </span>
      <h1 className="mt-5 text-2xl font-semibold tracking-tight">
        Convite indisponível
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">{message}</p>
      <Link
        href="/dashboard"
        className={cn(
          buttonVariants({ variant: "outline", size: "lg" }),
          "mt-6 h-10 w-full",
        )}
      >
        Ir para o Finora
      </Link>
    </div>
  );
}

export default async function AcceptInvitationPage({
  searchParams,
}: InvitationPageProps) {
  const params = await searchParams;
  const token = Array.isArray(params.token) ? params.token[0] : params.token;

  if (!token) {
    return <InvalidInvitation message="O link não contém um token válido." />;
  }

  const session = await auth();

  if (!session?.user?.id) {
    const next = encodeURIComponent(`/invitations/accept?token=${token}`);
    redirect(`/login?next=${next}`);
  }

  const invitation = await prisma.invitation.findUnique({
    where: { tokenHash: hashToken(token) },
    select: {
      id: true,
      email: true,
      role: true,
      status: true,
      expiresAt: true,
      organization: { select: { id: true, name: true } },
      invitedBy: { select: { name: true, email: true } },
    },
  });

  if (
    !invitation ||
    invitation.status !== "PENDING" ||
    invitation.expiresAt <= new Date()
  ) {
    return (
      <InvalidInvitation message="Este convite é inválido, já foi usado ou expirou." />
    );
  }

  if (
    !session.user.email ||
    session.user.email.toLowerCase() !== invitation.email.toLowerCase()
  ) {
    return (
      <InvalidInvitation
        message={`Este convite foi enviado para ${invitation.email}. Entre com essa conta para aceitar.`}
      />
    );
  }

  const existingMembership = await prisma.membership.findUnique({
    where: {
      userId_organizationId: {
        userId: session.user.id,
        organizationId: invitation.organization.id,
      },
    },
    select: { id: true },
  });

  if (existingMembership) {
    return (
      <div className="w-full max-w-md rounded-2xl border border-border/80 bg-card p-8 shadow-sm">
        <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <MailOpen className="size-5" aria-hidden="true" />
        </span>
        <h1 className="mt-5 text-2xl font-semibold tracking-tight">
          Você já faz parte
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Sua conta já participa de {invitation.organization.name}.
        </p>
        <Link
          href="/dashboard"
          className={cn(buttonVariants({ size: "lg" }), "mt-6 h-10 w-full")}
        >
          Ir para o dashboard
        </Link>
      </div>
    );
  }

  const inviterName =
    invitation.invitedBy.name ?? invitation.invitedBy.email ?? "Um membro";

  return (
    <div className="w-full max-w-md rounded-2xl border border-border/80 bg-card p-8 shadow-sm">
      <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
        <MailOpen className="size-5" aria-hidden="true" />
      </span>

      <h1 className="mt-5 text-2xl font-semibold tracking-tight">
        Convite para {invitation.organization.name}
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {inviterName} convidou você para participar como{" "}
        <strong>{ROLE_LABELS[invitation.role]}</strong>. O convite foi enviado
        para {invitation.email}.
      </p>

      <div className="mt-6">
        <AcceptInvitationForm token={token} />
      </div>
    </div>
  );
}
