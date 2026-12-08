import { notFound } from "next/navigation";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { CustomerForm } from "@/features/customers/components/customer-form";
import { prisma } from "@/lib/prisma";
import { requireActiveOrganization } from "@/server/organizations/active";

type EditCustomerPageProps = {
  params: Promise<{ id: string }>;
};

export default async function EditCustomerPage({
  params,
}: EditCustomerPageProps) {
  const { id } = await params;
  const { organization } = await requireActiveOrganization();

  const customer = await prisma.customer.findFirst({
    where: { id, organizationId: organization.id },
  });

  if (!customer) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <p className="text-sm text-muted-foreground">Clientes</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">
          Editar cliente
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Atualize os dados de contato e endereço.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{customer.name}</CardTitle>
          <CardDescription>
            Alterações não afetam cobranças já emitidas.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <CustomerForm
            mode="edit"
            customer={{
              id: customer.id,
              name: customer.name,
              email: customer.email,
              phone: customer.phone,
              document: customer.document,
              street: customer.street,
              number: customer.number,
              complement: customer.complement,
              district: customer.district,
              city: customer.city,
              state: customer.state,
              zipCode: customer.zipCode,
              notes: customer.notes,
            }}
          />
        </CardContent>
      </Card>
    </div>
  );
}
