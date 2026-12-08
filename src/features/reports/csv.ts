export function escapeCsvField(value: string): string {
  if (/[";\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }

  return value;
}

export function buildCsv(rows: string[][]): string {
  const body = rows
    .map((row) => row.map((field) => escapeCsvField(field)).join(";"))
    .join("\r\n");

  // BOM para o Excel reconhecer UTF-8 em pt-BR.
  return `\uFEFF${body}`;
}
