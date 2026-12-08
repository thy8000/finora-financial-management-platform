import { notFound, redirect } from "next/navigation";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { AccountForm } from "@/features/accounts/components/account-form";
import { prisma } from "@/lib/prisma";
import { requireActiveOrganization } from "@/server/organizations/active";
import { can } from "@/server/permissions";

type EditAccountPageProps = {
  params: Promise<{ id: string }>;
};

export default async function EditAccountPage({
  params,
}: EditAccountPageProps) {
  const { id } = await params;
  const { organization, membership } = await requireActiveOrganization();

  if (!can(membership.role, "accounts:manage")) {
    redirect("/accounts");
  }

  const account = await prisma.financialAccount.findFirst({
    where: { id, organizationId: organization.id },
    select: {
      id: true,
      name: true,
      type: true,
      initialBalance: true,
    },
  });

  if (!account) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <p className="text-sm text-muted-foreground">Contas</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">
          Editar conta
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Alterações no saldo inicial afetam o saldo consolidado.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{account.name}</CardTitle>
          <CardDescription>
            Ajuste os dados cadastrais e o saldo inicial.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <AccountForm
            mode="edit"
            account={{
              id: account.id,
              name: account.name,
              type: account.type,
              initialBalance: account.initialBalance.toString(),
            }}
          />
        </CardContent>
      </Card>
    </div>
  );
}
