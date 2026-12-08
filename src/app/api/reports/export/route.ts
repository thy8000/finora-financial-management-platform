import { NextResponse } from "next/server";

import { buildCsv } from "@/features/reports/csv";
import { parseCivilDateInput, toCivilDateInputValue } from "@/lib/date";
import { prisma } from "@/lib/prisma";
import { getActiveOrganization } from "@/server/organizations/active";

export const dynamic = "force-dynamic";

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const TYPE_LABELS = {
  INCOME: "Receita",
  EXPENSE: "Despesa",
} as const;

const STATUS_LABELS = {
  PENDING: "Pendente",
  PAID: "Pago",
  CANCELLED: "Cancelado",
} as const;

export async function GET(request: Request) {
  const context = await getActiveOrganization();

  if (!context) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const url = new URL(request.url);
  const from = url.searchParams.get("from") ?? "";
  const to = url.searchParams.get("to") ?? "";

  if (!DATE_PATTERN.test(from) || !DATE_PATTERN.test(to)) {
    return NextResponse.json(
      { error: "Informe from e to no formato YYYY-MM-DD." },
      { status: 400 },
    );
  }

  const fromDate = parseCivilDateInput(from);
  const toDate = parseCivilDateInput(to);

  if (fromDate > toDate) {
    return NextResponse.json(
      { error: "O período inicial não pode ser maior que o final." },
      { status: 400 },
    );
  }

  const transactions = await prisma.transaction.findMany({
    where: {
      organizationId: context.organization.id,
      status: { not: "CANCELLED" },
      transactionDate: { gte: fromDate, lte: toDate },
    },
    include: {
      financialAccount: { select: { name: true } },
      category: { select: { name: true } },
      customer: { select: { name: true } },
    },
    orderBy: [{ transactionDate: "asc" }, { createdAt: "asc" }],
  });

  const rows: string[][] = [
    [
      "Data",
      "Descrição",
      "Tipo",
      "Status",
      "Categoria",
      "Conta",
      "Cliente",
      "Valor",
    ],
    ...transactions.map((transaction) => [
      toCivilDateInputValue(transaction.transactionDate),
      transaction.description,
      TYPE_LABELS[transaction.type],
      STATUS_LABELS[transaction.status],
      transaction.category?.name ?? "",
      transaction.financialAccount.name,
      transaction.customer?.name ?? "",
      transaction.amount.toString().replace(".", ","),
    ]),
  ];

  const csv = buildCsv(rows);
  const filename = `finora-transacoes-${from}-a-${to}.csv`;

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
