import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { AccountForm } from "@/features/accounts/components/account-form";
import { requireActiveOrganization } from "@/server/organizations/active";
import { can } from "@/server/permissions";
import { redirect } from "next/navigation";

export default async function NewAccountPage() {
  const { membership } = await requireActiveOrganization();

  if (!can(membership.role, "accounts:manage")) {
    redirect("/accounts");
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <p className="text-sm text-muted-foreground">Contas</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">
          Nova conta
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Cadastre uma conta bancária, caixa ou investimento.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Dados da conta</CardTitle>
          <CardDescription>
            O saldo inicial é a base para o saldo conciliável.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <AccountForm mode="create" />
        </CardContent>
      </Card>
    </div>
  );
}
