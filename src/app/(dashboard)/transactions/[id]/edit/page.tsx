import { notFound, redirect } from "next/navigation";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { TransactionForm } from "@/features/transactions/components/transaction-form";
import {
  getTransactionDetail,
  getTransactionFormOptions,
} from "@/features/transactions/queries";
import { toCivilDateInputValue, toSaoPauloDateInputValue } from "@/lib/date";
import { requireActiveOrganization } from "@/server/organizations/active";
import { can } from "@/server/permissions";

type EditTransactionPageProps = {
  params: Promise<{ id: string }>;
};

export default async function EditTransactionPage({
  params,
}: EditTransactionPageProps) {
  const { id } = await params;
  const { organization, membership } = await requireActiveOrganization();

  if (!can(membership.role, "transactions:update")) {
    redirect(`/transactions/${id}`);
  }

  const transaction = await getTransactionDetail(organization.id, id);

  if (!transaction) {
    notFound();
  }

  if (transaction.status === "CANCELLED") {
    redirect(`/transactions/${transaction.id}`);
  }

  const { accounts, categories } = await getTransactionFormOptions(
    organization.id,
    {
      accountId: transaction.financialAccountId,
      categoryId: transaction.categoryId,
    },
  );

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <p className="text-sm text-muted-foreground">Transações</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">
          Editar transação
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Alterações de status podem mudar o saldo realizado.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{transaction.description}</CardTitle>
          <CardDescription>
            Ajuste os dados do lançamento e salve.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <TransactionForm
            mode="edit"
            transactionId={transaction.id}
            accounts={accounts}
            categories={categories}
            defaultValues={{
              type: transaction.type,
              description: transaction.description,
              amount: transaction.amount.toString().replace(".", ","),
              transactionDate: toCivilDateInputValue(
                transaction.transactionDate,
              ),
              dueDate: transaction.dueDate
                ? toCivilDateInputValue(transaction.dueDate)
                : "",
              status: transaction.status === "PAID" ? "PAID" : "PENDING",
              financialAccountId: transaction.financialAccountId,
              categoryId: transaction.categoryId ?? "",
              paidAt: transaction.paidAt
                ? toSaoPauloDateInputValue(transaction.paidAt)
                : "",
            }}
          />
        </CardContent>
      </Card>
    </div>
  );
}
