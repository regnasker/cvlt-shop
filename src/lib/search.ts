import type { Product } from '../data/products';

/** Minúsculas y sin tildes: "HÄXAN" y "haxan" deben coincidir. */
export function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();
}

/**
 * Busca por nombre del diseño y por título de la película (la gente busca
 * "nosferatu", no "Sinfonía del Horror"). Todas las palabras deben aparecer.
 * Los resultados que coinciden en el nombre del diseño van primero.
 */
export function searchProducts(query: string, catalog: readonly Product[]): Product[] {
  const terms = normalize(query).split(/\s+/).filter(Boolean);
  if (terms.length === 0) return [];
  const scored = catalog.flatMap((product) => {
    const name = normalize(product.name);
    const haystack = `${name} ${normalize(product.film)}`;
    if (!terms.every((t) => haystack.includes(t))) return [];
    const score = terms.filter((t) => name.includes(t)).length;
    return [{ product, score }];
  });
  return scored.sort((a, b) => b.score - a.score).map((s) => s.product);
}

export const catalogSearchUrl = (query: string) =>
  `/camisetas?q=${encodeURIComponent(query.trim())}`;
