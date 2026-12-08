const BRL = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

const DATE = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "America/Sao_Paulo",
});

const LONG_DATE = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "long",
  year: "numeric",
  timeZone: "America/Sao_Paulo",
});

const DATE_TIME = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Sao_Paulo",
});

const COMPACT_NUMBER = new Intl.NumberFormat("pt-BR", {
  notation: "compact",
  maximumFractionDigits: 1,
});

/**
 * Formata valores monetários para exibição. A entrada pode ser string
 * (ex.: Decimal serializado) ou number. Use apenas na apresentação —
 * cálculos financeiros devem usar Prisma.Decimal no servidor.
 */
export function formatCurrency(value: string | number): string {
  const amount = typeof value === "string" ? Number(value) : value;

  if (!Number.isFinite(amount)) {
    return "—";
  }

  return BRL.format(amount);
}

/**
 * Converte datas civis (YYYY-MM-DD) para meio-dia local, evitando que
 * o fuso horário altere o dia exibido.
 */
export function parseCivilDate(value: string | Date): Date {
  if (value instanceof Date) {
    return value;
  }

  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return new Date(`${value}T12:00:00`);
  }

  return new Date(value);
}

export function formatDate(value: string | Date): string {
  const date = parseCivilDate(value);
  return Number.isNaN(date.getTime()) ? "—" : DATE.format(date);
}

export function formatLongDate(value: string | Date): string {
  const date = parseCivilDate(value);
  return Number.isNaN(date.getTime()) ? "—" : LONG_DATE.format(date);
}

export function formatDateTime(value: string | Date): string {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : DATE_TIME.format(date);
}

export function formatCompactNumber(value: number): string {
  return Number.isFinite(value) ? COMPACT_NUMBER.format(value) : "—";
}
