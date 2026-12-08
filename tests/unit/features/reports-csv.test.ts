import { describe, expect, it } from "vitest";

import { buildCsv, escapeCsvField } from "@/features/reports/csv";

describe("CSV", () => {
  it("escapa campos com ponto e vírgula, aspas e quebra de linha", () => {
    expect(escapeCsvField("simples")).toBe("simples");
    expect(escapeCsvField("a;b")).toBe('"a;b"');
    expect(escapeCsvField('diz "oi"')).toBe('"diz ""oi"""');
    expect(escapeCsvField("linha\nnova")).toBe('"linha\nnova"');
  });

  it("gera CSV com BOM, separador e CRLF", () => {
    const csv = buildCsv([
      ["Data", "Descrição"],
      ["2026-12-01", "Receita; teste"],
    ]);

    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain("Data;Descrição");
    expect(csv).toContain('"Receita; teste"');
    expect(csv).toContain("\r\n");
  });
});
