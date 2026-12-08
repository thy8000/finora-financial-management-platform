import { KeyRound, ShieldCheck } from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { RevokeSessionsForm } from "@/features/auth/components/revoke-sessions-form";
import { requireActiveOrganization } from "@/server/organizations/active";

export default async function SecuritySettingsPage() {
  const { user, organization } = await requireActiveOrganization();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <p className="text-sm text-muted-foreground">Configurações</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">
          Segurança
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Controle o acesso à sua conta e às sessões ativas.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ShieldCheck className="size-4 text-primary" aria-hidden="true" />
            Sessão atual
          </CardTitle>
          <CardDescription>
            Sua sessão usa um token JWT seguro com validade de 7 dias.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="flex items-center justify-between gap-4 border-b border-border/60 pb-3">
            <span className="text-muted-foreground">Conta</span>
            <span>{user.email}</span>
          </div>
          <div className="flex items-center justify-between gap-4 border-b border-border/60 pb-3">
            <span className="text-muted-foreground">Organização ativa</span>
            <span>{organization.name}</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-muted-foreground">Verificação de e-mail</span>
            <span>{user.isEmailVerified ? "Verificado" : "Pendente"}</span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <KeyRound className="size-4 text-primary" aria-hidden="true" />
            Encerrar sessões
          </CardTitle>
          <CardDescription>
            Invalida todos os tokens emitidos até agora, incluindo este
            dispositivo. Use se suspeitar de acesso indevido.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Todas as sessões emitidas antes deste momento serão invalidadas.
          </p>
          <RevokeSessionsForm />
        </CardContent>
      </Card>
    </div>
  );
}
