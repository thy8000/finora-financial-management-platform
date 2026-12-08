import { describe, expect, it } from "vitest";

import { createTransactionSchema } from "@/features/transactions/schemas";

const valid = {
  type: "EXPENSE",
  description: "Aluguel",
  amount: "1.800,00",
  transactionDate: "2026-12-01",
  dueDate: "2026-12-10",
  status: "PENDING",
  financialAccountId: "b7e6c5a4-1234-4abc-9def-1234567890ab",
  categoryId: "",
  paidAt: "",
};

describe("createTransactionSchema", () => {
  it("aceita uma despesa pendente", () => {
    expect(createTransactionSchema.safeParse(valid).success).toBe(true);
  });

  it("aceita receita paga com data de pagamento", () => {
    expect(
      createTransactionSchema.safeParse({
        ...valid,
        type: "INCOME",
        status: "PAID",
        paidAt: "2026-12-02",
      }).success,
    ).toBe(true);
  });

  it("rejeita valor zero ou negativo", () => {
    expect(
      createTransactionSchema.safeParse({ ...valid, amount: "0,00" }).success,
    ).toBe(false);
    expect(
      createTransactionSchema.safeParse({ ...valid, amount: "-10,00" }).success,
    ).toBe(false);
  });

  it("rejeita data inválida", () => {
    expect(
      createTransactionSchema.safeParse({
        ...valid,
        transactionDate: "01/12/2026",
      }).success,
    ).toBe(false);
  });

  it("exige conta", () => {
    expect(
      createTransactionSchema.safeParse({
        ...valid,
        financialAccountId: "",
      }).success,
    ).toBe(false);
  });
});
