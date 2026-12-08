import Decimal from "decimal.js";

const MONEY_MAX_CENTS = Number.MAX_SAFE_INTEGER;

/**
 * Converte uma entrada humana em centavos.
 * Aceita "1.234,56", "1234,56", "1234.56" e "R$ 1.234,56".
 * Retorna null para zero, negativo, mais de 2 casas ou formato inválido.
 */
export function parseAmountToCents(
  input: string,
  { allowZero = false }: { allowZero?: boolean } = {},
): number | null {
  const cleaned = input.replace(/R\$/gi, "").replace(/\s/g, "").trim();

  if (!cleaned) {
    return null;
  }

  let normalized: string;

  if (cleaned.includes(",")) {
    if (!/^\d{1,3}(\.\d{3})*(,\d{1,2})?$|^\d+(,\d{1,2})?$/.test(cleaned)) {
      return null;
    }

    normalized = cleaned.replace(/\./g, "").replace(",", ".");
  } else if (/^\d+(\.\d{1,2})?$/.test(cleaned)) {
    normalized = cleaned;
  } else if (/^\d{1,3}(\.\d{3})+$/.test(cleaned)) {
    normalized = cleaned.replace(/\./g, "");
  } else {
    return null;
  }

  const value = new Decimal(normalized);

  if (!value.isFinite() || value.lt(0) || (!allowZero && value.lte(0))) {
    return null;
  }

  const cents = value.times(100);

  if (!cents.isInteger() || cents.gt(MONEY_MAX_CENTS)) {
    return null;
  }

  return cents.toNumber();
}

export function centsToDecimalString(cents: number): string {
  return new Decimal(cents).div(100).toFixed(2);
}

export function moneyToDecimal(value: string | number): Decimal {
  return new Decimal(value);
}

export function moneyToString(value: Decimal | string | number): string {
  return new Decimal(value).toFixed(2);
}
