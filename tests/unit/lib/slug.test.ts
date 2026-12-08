import { describe, expect, it } from "vitest";

import { slugify } from "@/lib/slug";

describe("slugify", () => {
  it("remove acentos e normaliza espaços", () => {
    expect(slugify("Padaria Pão Dourado")).toBe("padaria-pao-dourado");
  });

  it("remove pontuação e caracteres especiais", () => {
    expect(slugify("Studio Aurora & Cia. Ltda.")).toBe(
      "studio-aurora-cia-ltda",
    );
  });

  it("não deixa hífens nas pontas", () => {
    expect(slugify("  --Minha Empresa--  ")).toBe("minha-empresa");
  });

  it("retorna um fallback para nomes sem caracteres válidos", () => {
    expect(slugify("!!!")).toBe("organizacao");
    expect(slugify("")).toBe("organizacao");
  });

  it("limita o slug a 60 caracteres", () => {
    const slug = slugify("a".repeat(120));

    expect(slug).toHaveLength(60);
  });
});
