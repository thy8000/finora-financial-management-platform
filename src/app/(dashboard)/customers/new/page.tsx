import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { CustomerForm } from "@/features/customers/components/customer-form";
import { requireActiveOrganization } from "@/server/organizations/active";

export default async function NewCustomerPage() {
  await requireActiveOrganization();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <p className="text-sm text-muted-foreground">Clientes</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">
          Novo cliente
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Cadastre os dados de contato e endereço do cliente.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Dados do cliente</CardTitle>
          <CardDescription>
            CPF/CNPJ é validado quando informado.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <CustomerForm mode="create" />
        </CardContent>
      </Card>
    </div>
  );
}
