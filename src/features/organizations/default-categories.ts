import type { CategoryType } from "@/generated/prisma/enums";

export type DefaultCategory = {
  name: string;
  type: CategoryType;
  color: string;
};

export const DEFAULT_CATEGORIES: DefaultCategory[] = [
  { name: "Vendas", type: "INCOME", color: "#0f8a6b" },
  { name: "Serviços", type: "INCOME", color: "#0ea5a4" },
  { name: "Assinaturas", type: "INCOME", color: "#3b82f6" },
  { name: "Outras receitas", type: "INCOME", color: "#8b5cf6" },
  { name: "Aluguel", type: "EXPENSE", color: "#ef4444" },
  { name: "Salários", type: "EXPENSE", color: "#f97316" },
  { name: "Marketing", type: "EXPENSE", color: "#eab308" },
  { name: "Impostos", type: "EXPENSE", color: "#64748b" },
  { name: "Software", type: "EXPENSE", color: "#06b6d4" },
  { name: "Transporte", type: "EXPENSE", color: "#a855f7" },
  { name: "Alimentação", type: "EXPENSE", color: "#f43f5e" },
  { name: "Outras despesas", type: "EXPENSE", color: "#94a3b8" },
];
