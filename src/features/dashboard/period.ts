import {
  addDaysToCivilDate,
  formatCivilDate,
  parseCivilDateInput,
  todayCivilDate,
} from "@/lib/date";

export const PERIOD_RANGES = [
  { value: "7", label: "Últimos 7 dias" },
  { value: "30", label: "Últimos 30 dias" },
  { value: "90", label: "Últimos 3 meses" },
  { value: "180", label: "Últimos 6 meses" },
  { value: "custom", label: "Personalizado" },
] as const;

export type PeriodRange = (typeof PERIOD_RANGES)[number]["value"];

export type ResolvedPeriod = {
  range: PeriodRange;
  from: string;
  to: string;
  label: string;
  fromDate: Date;
  toDate: Date;
};

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function isDate(value: string | undefined): value is string {
  return Boolean(value && DATE_PATTERN.test(value));
}

export function resolvePeriod(
  params: { range?: string; from?: string; to?: string },
  today = todayCivilDate(),
): ResolvedPeriod {
  const range: PeriodRange =
    params.range === "7" ||
    params.range === "30" ||
    params.range === "90" ||
    params.range === "180" ||
    params.range === "custom"
      ? params.range
      : "30";

  if (range === "custom") {
    const from = isDate(params.from)
      ? params.from
      : addDaysToCivilDate(today, -29);
    const to = isDate(params.to) ? params.to : today;

    if (from <= to) {
      return {
        range,
        from,
        to,
        label: `${formatCivilDate(from)} a ${formatCivilDate(to)}`,
        fromDate: parseCivilDateInput(from),
        toDate: parseCivilDateInput(to),
      };
    }
  }

  const days = range === "custom" ? 30 : Number(range);
  const from = addDaysToCivilDate(today, -(days - 1));
  const labels: Record<string, string> = {
    "7": "Últimos 7 dias",
    "30": "Últimos 30 dias",
    "90": "Últimos 3 meses",
    "180": "Últimos 6 meses",
  };

  return {
    range: range === "custom" ? "30" : range,
    from,
    to: today,
    label: labels[range] ?? "Últimos 30 dias",
    fromDate: parseCivilDateInput(from),
    toDate: parseCivilDateInput(today),
  };
}
