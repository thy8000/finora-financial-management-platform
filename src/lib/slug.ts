/**
 * Gera um slug a partir de um nome. Remove acentos, pontuação e espaços
 * consecutivos. Retorna "organizacao" quando não sobra nenhum caractere.
 */
export function slugify(value: string): string {
  const slug = value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");

  return slug || "organizacao";
}
