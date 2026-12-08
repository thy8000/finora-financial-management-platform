import Decimal from "decimal.js";

import { getAccountsWithBalances } from "@/features/accounts/services";
import type { ResolvedPeriod } from "@/features/dashboard/period";
import {
  addDaysToCivilDate,
  isInvoiceOverdue,
  isOverdue,
  parseCivilDateInput,
  toCivilDateInputValue,
  todayCivilDate,
} from "@/lib/date";
import { prisma } from "@/lib/prisma";

const MONTHS = [
  "jan",
  "fev",
  "mar",
  "abr",
  "mai",
  "jun",
  "jul",
  "ago",
  "set",
  "out",
  "nov",
  "dez",
];

function monthKey(date: Date) {
  return toCivilDateInputValue(date).slice(0, 7);
}

function monthLabel(key: string) {
  return `${MONTHS[Number(key.slice(5, 7)) - 1]}/${key.slice(2, 4)}`;
}

function monthKeys(from: string, to: string) {
  const keys: string[] = [];
  const current = new Date(`${from.slice(0, 7)}-01T00:00:00.000Z`);
  const end = new Date(`${to.slice(0, 7)}-01T00:00:00.000Z`);

  while (current <= end) {
    keys.push(current.toISOString().slice(0, 7));
    current.setUTCMonth(current.getUTCMonth() + 1);
  }

  return keys;
}

function toNumber(value: Decimal) {
  return Number(value.toFixed(2));
}

export async function getDashboardData(
  organizationId: string,
  period: ResolvedPeriod,
) {
  const today = todayCivilDate();
  const todayDate = parseCivilDateInput(today);
  const nextWeekDate = parseCivilDateInput(addDaysToCivilDate(today, 7));

  const [
    periodTransactions,
    pendingTransactions,
    openInvoices,
    accounts,
    latestTransactions,
    overdueTransactions,
    upcomingTransactions,
    overdueInvoices,
  ] = await Promise.all([
    prisma.transaction.findMany({
      where: {
        organizationId,
        status: { not: "CANCELLED" },
        transactionDate: { gte: period.fromDate, lte: period.toDate },
      },
      select: {
        id: true,
        description: true,
        amount: true,
        type: true,
        status: true,
        transactionDate: true,
        dueDate: true,
        categoryId: true,
        customerId: true,
        category: { select: { name: true, color: true } },
        customer: { select: { name: true } },
      },
      orderBy: [{ transactionDate: "asc" }, { createdAt: "asc" }],
    }),
    prisma.transaction.findMany({
      where: {
        organizationId,
        status: "PENDING",
      },
      select: { type: true, amount: true },
    }),
    prisma.invoice.findMany({
      where: {
        organizationId,
        status: { in: ["PENDING", "PARTIALLY_PAID"] },
      },
      select: { total: true, amountPaid: true },
    }),
    getAccountsWithBalances(organizationId),
    prisma.transaction.findMany({
      where: { organizationId, status: { not: "CANCELLED" } },
      include: {
        financialAccount: { select: { name: true } },
        category: { select: { name: true, color: true } },
      },
      orderBy: [{ transactionDate: "desc" }, { createdAt: "desc" }],
      take: 5,
    }),
    prisma.transaction.findMany({
      where: {
        organizationId,
        status: "PENDING",
        dueDate: { lt: todayDate },
      },
      include: {
        financialAccount: { select: { name: true } },
        category: { select: { name: true, color: true } },
      },
      orderBy: { dueDate: "asc" },
      take: 5,
    }),
    prisma.transaction.findMany({
      where: {
        organizationId,
        status: "PENDING",
        dueDate: { gte: todayDate, lte: nextWeekDate },
      },
      include: {
        financialAccount: { select: { name: true } },
        category: { select: { name: true, color: true } },
      },
      orderBy: { dueDate: "asc" },
      take: 5,
    }),
    prisma.invoice.findMany({
      where: {
        organizationId,
        status: { in: ["PENDING", "PARTIALLY_PAID"] },
        dueDate: { lt: todayDate },
      },
      include: { customer: { select: { name: true } } },
      orderBy: { dueDate: "asc" },
      take: 5,
    }),
  ]);

  const keys = monthKeys(period.from, period.to);
  const monthly = new Map(
    keys.map((key) => [
      key,
      {
        income: new Decimal(0),
        expense: new Decimal(0),
        pendingIncome: new Decimal(0),
        pendingExpense: new Decimal(0),
      },
    ]),
  );

  const expenseByCategory = new Map<
    string,
    { name: string; color: string | null; value: Decimal }
  >();
  const revenueByCustomer = new Map<string, Decimal>();
  let realizedIncome = new Decimal(0);
  let realizedExpense = new Decimal(0);

  for (const transaction of periodTransactions) {
    const amount = new Decimal(transaction.amount.toString());
    const key = monthKey(transaction.transactionDate);
    const month = monthly.get(key);

    if (month) {
      if (transaction.status === "PAID") {
        if (transaction.type === "INCOME") {
          month.income = month.income.plus(amount);
        } else {
          month.expense = month.expense.plus(amount);
        }
      } else if (transaction.status === "PENDING") {
        if (transaction.type === "INCOME") {
          month.pendingIncome = month.pendingIncome.plus(amount);
        } else {
          month.pendingExpense = month.pendingExpense.plus(amount);
        }
      }
    }

    if (transaction.status !== "PAID") {
      continue;
    }

    if (transaction.type === "INCOME") {
      realizedIncome = realizedIncome.plus(amount);
      const customerName = transaction.customer?.name ?? "Sem cliente";
      revenueByCustomer.set(
        customerName,
        (revenueByCustomer.get(customerName) ?? new Decimal(0)).plus(amount),
      );
    } else {
      realizedExpense = realizedExpense.plus(amount);
      const categoryName = transaction.category?.name ?? "Sem categoria";
      const category = expenseByCategory.get(transaction.categoryId ?? "none");

      if (category) {
        category.value = category.value.plus(amount);
      } else {
        expenseByCategory.set(transaction.categoryId ?? "none", {
          name: categoryName,
          color: transaction.category?.color ?? null,
          value: amount,
        });
      }
    }
  }

  let cumulative = new Decimal(0);
  const monthlySeries = keys.map((key) => {
    const month = monthly.get(key) ?? {
      income: new Decimal(0),
      expense: new Decimal(0),
      pendingIncome: new Decimal(0),
      pendingExpense: new Decimal(0),
    };
    const result = month.income.minus(month.expense);
    cumulative = cumulative.plus(result);

    return {
      key,
      label: monthLabel(key),
      income: toNumber(month.income),
      expense: toNumber(month.expense),
      pendingIncome: toNumber(month.pendingIncome),
      pendingExpense: toNumber(month.pendingExpense),
      result: toNumber(result),
      cumulative: toNumber(cumulative),
    };
  });

  let pendingIncome = new Decimal(0);
  let pendingExpense = new Decimal(0);

  for (const transaction of pendingTransactions) {
    const amount = new Decimal(transaction.amount.toString());

    if (transaction.type === "INCOME") {
      pendingIncome = pendingIncome.plus(amount);
    } else {
      pendingExpense = pendingExpense.plus(amount);
    }
  }

  const openInvoicesTotal = openInvoices.reduce((total, invoice) => {
    return total.plus(
      new Decimal(invoice.total.toString()).minus(
        new Decimal(invoice.amountPaid.toString()),
      ),
    );
  }, new Decimal(0));

  const balance = accounts
    .filter((account) => account.isActive)
    .reduce((total, account) => total.plus(account.balance), new Decimal(0));

  return {
    period,
    cards: {
      balance: balance.toFixed(2),
      realizedIncome: realizedIncome.toFixed(2),
      realizedExpense: realizedExpense.toFixed(2),
      realizedResult: realizedIncome.minus(realizedExpense).toFixed(2),
      payable: pendingExpense.toFixed(2),
      receivable: pendingIncome.plus(openInvoicesTotal).toFixed(2),
    },
    monthly: monthlySeries,
    expensesByCategory: Array.from(expenseByCategory.values())
      .sort((a, b) => b.value.comparedTo(a.value))
      .map((category) => ({
        name: category.name,
        color: category.color,
        value: toNumber(category.value),
      })),
    revenueByCustomer: Array.from(revenueByCustomer.entries())
      .sort((a, b) => b[1].comparedTo(a[1]))
      .map(([name, value]) => ({ name, value: toNumber(value) })),
    latestTransactions: latestTransactions.map((transaction) => ({
      id: transaction.id,
      description: transaction.description,
      amount: transaction.amount.toString(),
      type: transaction.type,
      status: transaction.status,
      date: transaction.transactionDate,
      account: transaction.financialAccount.name,
      category: transaction.category,
      overdue: isOverdue(transaction.status, transaction.dueDate),
    })),
    overdueTransactions: overdueTransactions.map((transaction) => ({
      id: transaction.id,
      description: transaction.description,
      amount: transaction.amount.toString(),
      type: transaction.type,
      dueDate: transaction.dueDate,
      account: transaction.financialAccount.name,
      category: transaction.category,
    })),
    upcomingTransactions: upcomingTransactions.map((transaction) => ({
      id: transaction.id,
      description: transaction.description,
      amount: transaction.amount.toString(),
      type: transaction.type,
      dueDate: transaction.dueDate,
      account: transaction.financialAccount.name,
      category: transaction.category,
    })),
    overdueInvoices: overdueInvoices.map((invoice) => ({
      id: invoice.id,
      number: invoice.number,
      customer: invoice.customer.name,
      total: invoice.total.toString(),
      amountPaid: invoice.amountPaid.toString(),
      remaining: invoice.total.minus(invoice.amountPaid).toFixed(2),
      dueDate: invoice.dueDate,
      overdue: isInvoiceOverdue(invoice.status, invoice.dueDate, today),
    })),
  };
}
