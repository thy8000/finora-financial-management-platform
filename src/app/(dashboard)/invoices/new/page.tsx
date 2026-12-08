import Link from "next/link";
import { UserRound } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { InvoiceForm } from "@/features/invoices/components/invoice-form";
import { getInvoiceFormOptions } from "@/features/invoices/services";
import { cn } from "@/lib/utils";
import { requireActiveOrganization } from "@/server/organizations/active";

export default async function NewInvoicePage() {
  const { organization } = await requireActiveOrganization();
  const customers = await getInvoiceFormOptions(organization.id);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <p className="text-sm text-muted-foreground">Cobranças</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">
          Nova cobrança
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Adicione itens, desconto e vencimento. O número é gerado
          automaticamente.
        </p>
      </div>

      {customers.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <UserRound className="size-4 text-primary" aria-hidden="true" />
              Você precisa de um cliente
            </CardTitle>
            <CardDescription>
              Toda cobrança precisa estar vinculada a um cliente.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link
              href="/customers/new"
              className={cn(buttonVariants({ size: "lg" }), "h-10 gap-2")}
            >
              Criar cliente
            </Link>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Dados da cobrança</CardTitle>
            <CardDescription>
              O total é calculado a partir dos itens menos o desconto.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <InvoiceForm customers={customers} />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
