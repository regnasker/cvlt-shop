// Tipos y reglas del producto, compartidos por servidor y cliente.
// Sin dependencias de servidor: lo importan las islas de React.

export const SIZES = ['S', 'M', 'L', 'XL', 'XXL'] as const;
export type Size = (typeof SIZES)[number];

export const MOTIFS = ['moon', 'eye', 'spiral', 'hand'] as const;
export type Motif = (typeof MOTIFS)[number];

export const MAX_DISCOUNT_PERCENT = 90;
/** Unidades máximas por talla en una misma compra. */
export const MAX_QUANTITY = 10;

/** Ilustración generada que se muestra cuando el producto no tiene imagen. */
export interface ProductArt {
  shirt: string;
  ink: string;
  accent: string;
  motif: Motif;
}

export interface Product {
  id: string;
  name: string;
  /** Película homenajeada (opcional). */
  film: string;
  year: number | null;
  director: string;
  tagline: string;
  description: string;
  /** Precio base en céntimos de euro (unidad de Stripe). */
  priceCents: number;
  /** 0 = sin descuento. */
  discountPercent: number;
  /** URL pública de la imagen subida, o null para usar `art`. */
  image: string | null;
  /** Unidades por talla. Una talla con 0 unidades no está disponible. */
  stock: Record<Size, number>;
  /** Fecha del drop (YYYY-MM-DD). */
  releasedAt: string;
  /** Producto elegido en el panel como "última novedad" (como mucho uno). */
  isFeatured: boolean;
  art: ProductArt;
}

export function finalPriceCents(p: Pick<Product, 'priceCents' | 'discountPercent'>): number {
  return Math.round((p.priceCents * (100 - p.discountPercent)) / 100);
}

export function availableSizes(p: Pick<Product, 'stock'>): Size[] {
  return SIZES.filter((s) => p.stock[s] > 0);
}

export function totalStock(p: Pick<Product, 'stock'>): number {
  return SIZES.reduce((n, s) => n + p.stock[s], 0);
}

/** Texto que se pinta en la ilustración y en la línea "película · año". */
export function filmLabel(p: Pick<Product, 'film' | 'year'>): string {
  return [p.film, p.year].filter(Boolean).join(' · ');
}

/** Talla preseleccionada: M si hay stock, si no la primera disponible. */
export function defaultSize(p: Pick<Product, 'stock'>): Size | null {
  const sizes = availableSizes(p);
  return sizes.includes('M') ? 'M' : (sizes[0] ?? null);
}
