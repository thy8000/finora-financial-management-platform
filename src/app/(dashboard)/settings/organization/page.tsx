import { Building2, ShieldAlert } from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ArchiveOrganizationForm } from "@/features/organizations/components/archive-organization-form";
import { OrganizationSettingsForm } from "@/features/organizations/components/organization-settings-form";
import { formatDate } from "@/lib/format";
import { requireActiveOrganization } from "@/server/organizations/active";
import { can } from "@/server/permissions";

export default async function OrganizationSettingsPage() {
  const { organization, membership } = await requireActiveOrganization();
  const canEdit = can(membership.role, "organization:update");
  const canDelete = can(membership.role, "organization:delete");

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <p className="text-sm text-muted-foreground">Configurações</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">
          Organização
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Dados cadastrais usados em cobranças, relatórios e comunicações.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Building2 className="size-4 text-primary" aria-hidden="true" />
            Dados da empresa
          </CardTitle>
          <CardDescription>
            {canEdit
              ? "Proprietários e administradores podem editar estas informações."
              : "Você pode visualizar, mas não editar, estas informações."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <OrganizationSettingsForm
            canEdit={canEdit}
            defaultValues={{
              name: organization.name,
              document: organization.document ?? "",
              email: organization.email ?? "",
              phone: organization.phone ?? "",
            }}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Detalhes técnicos</CardTitle>
          <CardDescription>
            Informações controladas pela plataforma.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="flex items-center justify-between gap-4 border-b border-border/60 pb-3">
            <span className="text-muted-foreground">Slug</span>
            <span className="font-mono text-xs">{organization.slug}</span>
          </div>
          <div className="flex items-center justify-between gap-4 border-b border-border/60 pb-3">
            <span className="text-muted-foreground">Fuso horário</span>
            <span>{organization.timezone}</span>
          </div>
          <div className="flex items-center justify-between gap-4 border-b border-border/60 pb-3">
            <span className="text-muted-foreground">Moeda</span>
            <span>{organization.currency}</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-muted-foreground">Criada em</span>
            <span>{formatDate(organization.createdAt)}</span>
          </div>
        </CardContent>
      </Card>

      {canDelete ? (
        <Card className="border-destructive/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base text-destructive">
              <ShieldAlert className="size-4" aria-hidden="true" />
              Zona de risco
            </CardTitle>
            <CardDescription>
              Arquivar encerra o acesso à organização. Os dados financeiros são
              preservados e não são apagados.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ArchiveOrganizationForm organizationName={organization.name} />
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
