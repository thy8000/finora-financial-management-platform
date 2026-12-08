const SAO_PAULO_TIME_ZONE = "America/Sao_Paulo";

export function parseCivilDateInput(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

/**
 * Converte uma data civil em um instante ao meio-dia UTC.
 * Usado em colunas timestamp (ex.: paidAt) para que a data exibida em
 * São Paulo não caia no dia anterior.
 */
export function parseCivilDateInstant(value: string): Date {
  return new Date(`${value}T12:00:00.000Z`);
}

export function toCivilDateInputValue(value: Date): string {
  return value.toISOString().slice(0, 10);
}

export function todayCivilDate(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: SAO_PAULO_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function toSaoPauloDateInputValue(value: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: SAO_PAULO_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(value);
}

export function addDaysToCivilDate(value: string, days: number): string {
  const date = parseCivilDateInput(value);
  date.setUTCDate(date.getUTCDate() + days);
  return toCivilDateInputValue(date);
}

export function isOverdue(
  status: string,
  dueDate: Date | null,
  today = todayCivilDate(),
): boolean {
  if (status !== "PENDING" || !dueDate) {
    return false;
  }

  return toCivilDateInputValue(dueDate) < today;
}

export function isInvoiceOverdue(
  status: string,
  dueDate: Date | null,
  today = todayCivilDate(),
): boolean {
  if (!dueDate || (status !== "PENDING" && status !== "PARTIALLY_PAID")) {
    return false;
  }

  return toCivilDateInputValue(dueDate) < today;
}

export function formatCivilDate(value: Date | string): string {
  const iso =
    typeof value === "string"
      ? value.slice(0, 10)
      : value.toISOString().slice(0, 10);
  const [year, month, day] = iso.split("-");

  if (!year || !month || !day) {
    return "—";
  }

  return `${day}/${month}/${year}`;
}
