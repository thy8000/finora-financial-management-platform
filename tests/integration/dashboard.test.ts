import { randomUUID } from "node:crypto";

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { resolvePeriod } from "@/features/dashboard/period";
import { getDashboardData } from "@/features/dashboard/services";
import {
  addDaysToCivilDate,
  parseCivilDateInput,
  parseCivilDateInstant,
  todayCivilDate,
} from "@/lib/date";

import {
  cleanupOrganizations,
  createOrganizationForUser,
  createUser,
  isDatabaseAvailable,
  prisma,
} from "./helpers/db";

const databaseAvailable = await isDatabaseAvailable();

describe.skipIf(!databaseAvailable)("dashboard e relatórios", () => {
  const suffix = randomUUID().slice(0, 8);
  let userId = "";
  let organizationId = "";
  let customerId = "";
  let incomeCategoryId = "";
  let expenseCategoryId = "";
  let accountId = "";

  const today = todayCivilDate();
  const period = resolvePeriod({ range: "30" }, today);

  beforeAll(async () => {
    if (!prisma) {
      return;
    }

    const user = await createUser({
      email: `dashboard-${suffix}@finora.test`,
    });
    userId = user.id;

    const organization = await createOrganizationForUser({
      userId,
      name: `Dashboard ${suffix}`,
    });
    organizationId = organization.id;

    const [customer, account, incomeCategory, expenseCategory] =
      await Promise.all([
        prisma.customer.create({
          data: { organizationId, name: "Cliente Dashboard" },
        }),
        prisma.financialAccount.create({
          data: {
            organizationId,
            name: "Conta Dashboard",
            type: "CHECKING",
            initialBalance: "500.00",
          },
        }),
        prisma.category.create({
          data: {
            organizationId,
            name: "Receitas Dashboard",
            type: "INCOME",
            color: "#0f8a6b",
          },
        }),
        prisma.category.create({
          data: {
            organizationId,
            name: "Despesas Dashboard",
            type: "EXPENSE",
            color: "#ef4444",
          },
        }),
      ]);

    customerId = customer.id;
    accountId = account.id;
    incomeCategoryId = incomeCategory.id;
    expenseCategoryId = expenseCategory.id;

    const paidAt = parseCivilDateInstant(today);
    const transactionDate = parseCivilDateInput(today);

    await prisma.transaction.createMany({
      data: [
        {
          organizationId,
          financialAccountId: accountId,
          categoryId: incomeCategoryId,
          customerId,
          description: "Receita paga dashboard",
          amount: "1000.00",
          type: "INCOME",
          status: "PAID",
          transactionDate,
          dueDate: transactionDate,
          paidAt,
          createdById: userId,
        },
        {
          organizationId,
          financialAccountId: accountId,
          categoryId: expenseCategoryId,
          description: "Despesa paga dashboard",
          amount: "400.00",
          type: "EXPENSE",
          status: "PAID",
          transactionDate,
          dueDate: transactionDate,
          paidAt,
          createdById: userId,
        },
        {
          organizationId,
          financialAccountId: accountId,
          categoryId: incomeCategoryId,
          description: "Receita pendente dashboard",
          amount: "300.00",
          type: "INCOME",
          status: "PENDING",
          transactionDate,
          dueDate: parseCivilDateInput(addDaysToCivilDate(today, 5)),
          createdById: userId,
        },
        {
          organizationId,
          financialAccountId: accountId,
          categoryId: expenseCategoryId,
          description: "Despesa pendente dashboard",
          amount: "200.00",
          type: "EXPENSE",
          status: "PENDING",
          transactionDate,
          dueDate: parseCivilDateInput(addDaysToCivilDate(today, 7)),
          createdById: userId,
        },
        {
          organizationId,
          financialAccountId: accountId,
          categoryId: expenseCategoryId,
          description: "Despesa atrasada dashboard",
          amount: "50.00",
          type: "EXPENSE",
          status: "PENDING",
          transactionDate: parseCivilDateInput(addDaysToCivilDate(today, -10)),
          dueDate: parseCivilDateInput(addDaysToCivilDate(today, -2)),
          createdById: userId,
        },
      ],
    });

    await prisma.invoice.createMany({
      data: [
        {
          organizationId,
          customerId,
          number: `${period.from.slice(0, 4)}-9901`,
          description: "Cobrança parcial dashboard",
          subtotal: "500.00",
          discount: "0.00",
          total: "500.00",
          amountPaid: "100.00",
          status: "PARTIALLY_PAID",
          issueDate: parseCivilDateInput(today),
          dueDate: parseCivilDateInput(addDaysToCivilDate(today, 10)),
        },
        {
          organizationId,
          customerId,
          number: `${period.from.slice(0, 4)}-9902`,
          description: "Cobrança atrasada dashboard",
          subtotal: "200.00",
          discount: "0.00",
          total: "200.00",
          amountPaid: "0.00",
          status: "PENDING",
          issueDate: parseCivilDateInput(addDaysToCivilDate(today, -10)),
          dueDate: parseCivilDateInput(addDaysToCivilDate(today, -5)),
        },
      ],
    });
  });

  afterAll(async () => {
    await cleanupOrganizations([organizationId], [userId]);
    await prisma?.$disconnect();
  });

  it("calcula cards, fluxo mensal, categorias, clientes e atrasos", async () => {
    const data = await getDashboardData(organizationId, period);

    expect(data.cards.balance).toBe("1100.00");
    expect(data.cards.realizedIncome).toBe("1000.00");
    expect(data.cards.realizedExpense).toBe("400.00");
    expect(data.cards.realizedResult).toBe("600.00");
    expect(data.cards.payable).toBe("250.00");
    expect(data.cards.receivable).toBe("900.00");

    const currentMonth = data.monthly.find(
      (month) => month.key === today.slice(0, 7),
    );
    expect(currentMonth?.income).toBe(1000);
    expect(currentMonth?.expense).toBe(400);
    expect(currentMonth?.result).toBe(600);
    expect(currentMonth?.pendingIncome).toBe(300);
    expect(currentMonth?.pendingExpense).toBe(200);

    expect(data.expensesByCategory).toEqual([
      expect.objectContaining({ name: "Despesas Dashboard", value: 400 }),
    ]);
    expect(data.revenueByCustomer).toEqual([
      expect.objectContaining({ name: "Cliente Dashboard", value: 1000 }),
    ]);
    expect(data.overdueTransactions).toHaveLength(1);
    expect(data.overdueInvoices).toHaveLength(1);
    expect(data.overdueInvoices[0]?.number).toBe(
      `${period.from.slice(0, 4)}-9902`,
    );
  });
});
