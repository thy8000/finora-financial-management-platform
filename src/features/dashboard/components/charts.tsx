"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { formatCompactNumber, formatCurrency } from "@/lib/format";

const PALETTE = [
  "#0f8a6b",
  "#3b82f6",
  "#f59e0b",
  "#ef4444",
  "#8b5cf6",
  "#06b6d4",
  "#84cc16",
  "#f97316",
  "#64748b",
];

const TOOLTIP_STYLE = {
  borderRadius: 8,
  borderColor: "#e5e7eb",
  fontSize: 12,
};

function EmptyChart({ message }: { message: string }) {
  return (
    <div className="flex h-72 items-center justify-center rounded-xl border border-dashed border-border text-sm text-muted-foreground">
      {message}
    </div>
  );
}

type MonthlyPoint = {
  label: string;
  income: number;
  expense: number;
  result: number;
  cumulative: number;
};

export function IncomeExpenseChart({ data }: { data: MonthlyPoint[] }) {
  if (!data.some((point) => point.income > 0 || point.expense > 0)) {
    return <EmptyChart message="Nenhuma receita ou despesa paga no período." />;
  }

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            fontSize={12}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            fontSize={12}
            tickFormatter={(value) => formatCompactNumber(Number(value))}
          />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            formatter={(value) => formatCurrency(Number(value))}
          />
          <Legend />
          <Bar
            dataKey="income"
            name="Receitas"
            fill="#0f8a6b"
            radius={[4, 4, 0, 0]}
          />
          <Bar
            dataKey="expense"
            name="Despesas"
            fill="#ef4444"
            radius={[4, 4, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function MonthlyEvolutionChart({ data }: { data: MonthlyPoint[] }) {
  if (!data.some((point) => point.cumulative !== 0 || point.result !== 0)) {
    return <EmptyChart message="Sem movimentação realizada no período." />;
  }

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={data}
          margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
        >
          <defs>
            <linearGradient id="cumulativeFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#0f8a6b" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#0f8a6b" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            fontSize={12}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            fontSize={12}
            tickFormatter={(value) => formatCompactNumber(Number(value))}
          />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            formatter={(value) => formatCurrency(Number(value))}
          />
          <Legend />
          <Area
            type="monotone"
            dataKey="cumulative"
            name="Resultado acumulado"
            stroke="#0f8a6b"
            fill="url(#cumulativeFill)"
            strokeWidth={2}
          />
          <Area
            type="monotone"
            dataKey="result"
            name="Resultado do mês"
            stroke="#3b82f6"
            fill="transparent"
            strokeWidth={2}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

type CategoryPoint = {
  name: string;
  value: number;
  color: string | null;
};

export function ExpenseCategoryChart({ data }: { data: CategoryPoint[] }) {
  if (data.length === 0) {
    return <EmptyChart message="Nenhuma despesa paga no período." />;
  }

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            innerRadius={55}
            outerRadius={85}
            paddingAngle={2}
          >
            {data.map((entry, index) => (
              <Cell
                key={entry.name}
                fill={entry.color ?? PALETTE[index % PALETTE.length]}
              />
            ))}
          </Pie>
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            formatter={(value) => formatCurrency(Number(value))}
          />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

type CustomerPoint = { name: string; value: number };

export function CustomerRevenueChart({ data }: { data: CustomerPoint[] }) {
  if (data.length === 0) {
    return (
      <EmptyChart message="Nenhuma receita paga por cliente no período." />
    );
  }

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 8, right: 16, left: 8, bottom: 0 }}
        >
          <CartesianGrid strokeDasharray="3 3" horizontal={false} />
          <XAxis
            type="number"
            tickLine={false}
            axisLine={false}
            fontSize={12}
            tickFormatter={(value) => formatCompactNumber(Number(value))}
          />
          <YAxis
            type="category"
            dataKey="name"
            width={110}
            tickLine={false}
            axisLine={false}
            fontSize={12}
          />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            formatter={(value) => formatCurrency(Number(value))}
          />
          <Bar
            dataKey="value"
            name="Receitas"
            fill="#0f8a6b"
            radius={[0, 4, 4, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
