import { describe, expect, it } from "vitest";

import { customerSchema } from "@/features/customers/schemas";
import {
  invoiceFormSchema,
  registerPaymentSchema,
} from "@/features/invoices/schemas";

const customer = {
  name: "Cliente Teste",
  email: "cliente@empresa.com",
  phone: "",
  document: "11.222.333/0001-81",
  street: "",
  number: "",
  complement: "",
  district: "",
  city: "",
  state: "sp",
  zipCode: "01000-000",
  notes: "",
};

describe("customerSchema", () => {
  it("normaliza UF e aceita CNPJ válido", () => {
    const parsed = customerSchema.parse(customer);

    expect(parsed.state).toBe("SP");
    expect(parsed.document).toBe("11.222.333/0001-81");
  });

  it("rejeita documento inválido", () => {
    expect(
      customerSchema.safeParse({
        ...customer,
        document: "11.222.333/0001-80",
      }).success,
    ).toBe(false);
  });

  it("rejeita CEP inválido", () => {
    expect(
      customerSchema.safeParse({ ...customer, zipCode: "123" }).success,
    ).toBe(false);
  });
});

const invoice = {
  customerId: "b7e6c5a4-1234-4abc-9def-1234567890ab",
  description: "Cobrança",
  issueDate: "2026-12-01",
  dueDate: "2026-12-31",
  discount: "10,00",
  items: [
    {
      description: "Item",
      quantity: "2",
      unitPrice: "50,00",
    },
  ],
};

describe("invoiceFormSchema", () => {
  it("aceita cobrança válida", () => {
    expect(invoiceFormSchema.safeParse(invoice).success).toBe(true);
  });

  it("rejeita vencimento anterior à emissão", () => {
    expect(
      invoiceFormSchema.safeParse({
        ...invoice,
        dueDate: "2026-11-30",
      }).success,
    ).toBe(false);
  });

  it("exige pelo menos um item", () => {
    expect(invoiceFormSchema.safeParse({ ...invoice, items: [] }).success).toBe(
      false,
    );
  });

  it("rejeita quantidade inválida", () => {
    expect(
      invoiceFormSchema.safeParse({
        ...invoice,
        items: [{ description: "Item", quantity: "0", unitPrice: "10,00" }],
      }).success,
    ).toBe(false);
  });
});

describe("registerPaymentSchema", () => {
  const payment = {
    invoiceId: "b7e6c5a4-1234-4abc-9def-1234567890ab",
    amount: "50,00",
    paidAt: "2026-12-01",
    method: "PIX",
    financialAccountId: "a7e6c5a4-1234-4abc-9def-1234567890ab",
    reference: "",
    idempotencyKey: "12345678-abcd",
  };

  it("aceita pagamento válido", () => {
    expect(registerPaymentSchema.safeParse(payment).success).toBe(true);
  });

  it("rejeita valor zero e forma inválida", () => {
    expect(
      registerPaymentSchema.safeParse({ ...payment, amount: "0,00" }).success,
    ).toBe(false);
    expect(
      registerPaymentSchema.safeParse({ ...payment, method: "CHEQUE" }).success,
    ).toBe(false);
  });
});
