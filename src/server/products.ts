import { MOTIFS, SIZES, type Product, type ProductArt, type Size } from '../lib/product';
import { getDb, transaction } from './db';
import { imageUrl } from './images';

interface ProductRow {
  id: string;
  name: string;
  film: string;
  year: number | null;
  director: string;
  tagline: string;
  description: string;
  price_cents: number;
  discount_percent: number;
  image: string | null;
  art: string;
  is_featured: number;
  released_at: string;
}

function loadStock(ids: string[]): Map<string, Record<Size, number>> {
  const result = new Map<string, Record<Size, number>>(
    ids.map((id) => [id, Object.fromEntries(SIZES.map((s) => [s, 0])) as Record<Size, number>]),
  );
  const rows = getDb().prepare('SELECT product_id, size, quantity FROM product_stock').all() as {
    product_id: string;
    size: Size;
    quantity: number;
  }[];
  for (const r of rows) {
    const stock = result.get(r.product_id);
    if (stock && r.size in stock) stock[r.size] = r.quantity;
  }
  return result;
}

function toProduct(row: ProductRow, stock: Record<Size, number>): Product {
  return {
    id: row.id,
    name: row.name,
    film: row.film,
    year: row.year,
    director: row.director,
    tagline: row.tagline,
    description: row.description,
    priceCents: row.price_cents,
    discountPercent: row.discount_percent,
    image: imageUrl(row.image),
    stock,
    releasedAt: row.released_at,
    isFeatured: row.is_featured === 1,
    art: JSON.parse(row.art) as ProductArt,
  };
}

/** Catálogo completo, del lanzamiento más reciente al más antiguo. */
export function listProducts(): Product[] {
  const rows = getDb()
    .prepare('SELECT * FROM products ORDER BY released_at DESC, created_at DESC')
    .all() as unknown as ProductRow[];
  const stock = loadStock(rows.map((r) => r.id));
  return rows.map((r) => toProduct(r, stock.get(r.id)!));
}

export function getProduct(id: string): Product | null {
  return listProducts().find((p) => p.id === id) ?? null;
}

/** La "última novedad": la elegida en el panel o, si no hay, el drop más reciente. */
export function getFeaturedProduct(catalog = listProducts()): Product | null {
  return catalog.find((p) => p.isFeatured) ?? catalog[0] ?? null;
}

export function getImageName(id: string): string | null {
  const row = getDb().prepare('SELECT image FROM products WHERE id = ?').get(id) as
    | { image: string | null }
    | undefined;
  return row?.image ?? null;
}

// ── Escritura ───────────────────────────────────────────────

export interface ProductInput {
  name: string;
  film: string;
  year: number | null;
  director: string;
  tagline: string;
  description: string;
  priceCents: number;
  discountPercent: number;
  stock: Record<Size, number>;
  releasedAt: string;
  isFeatured: boolean;
}

function slugify(text: string): string {
  return (
    text
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'camiseta'
  );
}

export function newProductId(name: string): string {
  const base = slugify(name);
  const exists = getDb().prepare('SELECT 1 FROM products WHERE id = ?');
  let id = base;
  for (let n = 2; exists.get(id); n++) id = `${base}-${n}`;
  return id;
}

/** Ilustración de respaldo para productos nuevos, estable para cada id. */
function defaultArt(id: string): ProductArt {
  const hash = [...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  const accents = ['#c1121f', '#7fb5b0', '#e0a526', '#6fae3a', '#9b2c5a', '#b5651d'];
  return {
    shirt: '#111014',
    ink: '#e8e2d6',
    accent: accents[hash % accents.length],
    motif: MOTIFS[hash % MOTIFS.length],
  };
}

function writeStock(id: string, stock: Record<Size, number>) {
  const upsert = getDb().prepare(`
    INSERT INTO product_stock (product_id, size, quantity) VALUES (?, ?, ?)
    ON CONFLICT (product_id, size) DO UPDATE SET quantity = excluded.quantity`);
  for (const size of SIZES) upsert.run(id, size, stock[size]);
}

function clearFeaturedUnless(id: string, isFeatured: boolean) {
  if (isFeatured) getDb().prepare('UPDATE products SET is_featured = 0 WHERE id <> ?').run(id);
}

export function createProduct(id: string, input: ProductInput, image: string | null): void {
  transaction(() => {
    clearFeaturedUnless(id, input.isFeatured);
    getDb()
      .prepare(
        `INSERT INTO products (id, name, film, year, director, tagline, description, price_cents,
                               discount_percent, image, art, is_featured, released_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        id, input.name, input.film, input.year, input.director, input.tagline, input.description,
        input.priceCents, input.discountPercent, image, JSON.stringify(defaultArt(id)),
        input.isFeatured ? 1 : 0, input.releasedAt,
      );
    writeStock(id, input.stock);
  });
}

/** `image`: undefined = no tocar; null = quitar; string = nueva imagen. */
export function updateProduct(id: string, input: ProductInput, image?: string | null): boolean {
  return transaction(() => {
    clearFeaturedUnless(id, input.isFeatured);
    const { changes } = getDb()
      .prepare(
        `UPDATE products SET name = ?, film = ?, year = ?, director = ?, tagline = ?, description = ?,
                price_cents = ?, discount_percent = ?, is_featured = ?, released_at = ?,
                image = CASE WHEN ? THEN ? ELSE image END,
                updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
         WHERE id = ?`,
      )
      .run(
        input.name, input.film, input.year, input.director, input.tagline, input.description,
        input.priceCents, input.discountPercent, input.isFeatured ? 1 : 0, input.releasedAt,
        image === undefined ? 0 : 1, image ?? null, id,
      );
    if (changes === 0) return false;
    writeStock(id, input.stock);
    return true;
  });
}

export function deleteProduct(id: string): boolean {
  return getDb().prepare('DELETE FROM products WHERE id = ?').run(id).changes > 0;
}

export function setFeatured(id: string): boolean {
  return transaction(() => {
    const exists = getDb().prepare('SELECT 1 FROM products WHERE id = ?').get(id);
    if (!exists) return false;
    getDb().prepare('UPDATE products SET is_featured = 0 WHERE is_featured = 1').run();
    getDb().prepare('UPDATE products SET is_featured = 1 WHERE id = ?').run(id);
    return true;
  });
}
