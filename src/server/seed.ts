// Datos iniciales. El catálogo se siembra siempre (base vacía); los pedidos de
// ejemplo solo en desarrollo y marcados con is_demo = 1.
// Películas de terror clásicas de dominio público (al menos en EE. UU.);
// revisar derechos por país antes de vender.
import type { DatabaseSync } from 'node:sqlite';
import { SIZES, finalPriceCents, type ProductArt, type Size } from '../lib/product';

interface SeedProduct {
  id: string;
  name: string;
  film: string;
  year: number;
  director: string;
  tagline: string;
  description: string;
  priceCents: number;
  discountPercent?: number;
  sizes: readonly Size[];
  releasedAt: string;
  featured?: boolean;
  art: ProductArt;
}

const CATALOG: SeedProduct[] = [
  {
    id: 'carnival-of-souls',
    name: 'Saltair Pavilion',
    film: 'Carnival of Souls',
    year: 1962,
    director: 'Herk Harvey',
    tagline: 'Ella no pertenece al mundo de los vivos.',
    description:
      'Homenaje al pabellón abandonado donde bailan los muertos. Serigrafía a dos tintas sobre algodón orgánico de 220 g, tacto vintage.',
    priceCents: 3400,
    sizes: SIZES,
    releasedAt: '2026-12-12',
    featured: true,
    art: { shirt: '#111014', ink: '#e8e2d6', accent: '#7fb5b0', motif: 'spiral' },
  },
  {
    id: 'nosferatu',
    name: 'Sinfonía del Horror',
    film: 'Nosferatu',
    year: 1922,
    director: 'F. W. Murnau',
    tagline: 'La sombra sube la escalera.',
    description:
      'La silueta más famosa del expresionismo alemán, en tinta hueso sobre negro profundo. Corte regular, cuello reforzado.',
    priceCents: 2900,
    sizes: SIZES,
    releasedAt: '2026-11-20',
    art: { shirt: '#0d0d0f', ink: '#e8e2d6', accent: '#c1121f', motif: 'hand' },
  },
  {
    id: 'night-of-the-living-dead',
    name: 'Vienen a por ti, Bárbara',
    film: 'La noche de los muertos vivientes',
    year: 1968,
    director: 'George A. Romero',
    tagline: 'Encerrados en la granja hasta el amanecer.',
    description:
      'Grano de 16 mm y titulares de pánico. Estampado frontal a gran formato con acabado envejecido.',
    priceCents: 3200,
    discountPercent: 15,
    sizes: SIZES,
    releasedAt: '2026-11-02',
    art: { shirt: '#1a1a1a', ink: '#d9d3c7', accent: '#c1121f', motif: 'eye' },
  },
  {
    id: 'caligari',
    name: 'Gabinete 1920',
    film: 'El gabinete del Dr. Caligari',
    year: 1920,
    director: 'Robert Wiene',
    tagline: 'Tú también debes convertirte en Caligari.',
    description:
      'Ángulos imposibles y sombras pintadas. Diseño inspirado en los decorados expresionistas del film.',
    priceCents: 2900,
    sizes: SIZES,
    releasedAt: '2026-10-15',
    art: { shirt: '#14110f', ink: '#d8c9a3', accent: '#8a6d3b', motif: 'spiral' },
  },
  {
    id: 'haxan',
    name: 'Brujería a través de los tiempos',
    film: 'Häxan',
    year: 1922,
    director: 'Benjamin Christensen',
    tagline: 'El aquelarre nunca terminó.',
    description:
      'Grabados demonológicos reinterpretados. Tinta al agua sobre algodón negro lavado a la piedra.',
    priceCents: 3200,
    sizes: ['S', 'M', 'L', 'XL'],
    releasedAt: '2026-10-01',
    art: { shirt: '#0f0d0d', ink: '#e2d5c0', accent: '#b5651d', motif: 'moon' },
  },
  {
    id: 'white-zombie',
    name: 'Ingenio Legendre',
    film: 'White Zombie',
    year: 1932,
    director: 'Victor Halperin',
    tagline: 'Ellos trabajan sin descanso en el molino.',
    description:
      'La mirada hipnótica de Bela Lugosi reducida a puro símbolo. Estampado en verde fósforo que brilla en la oscuridad.',
    priceCents: 3000,
    sizes: SIZES,
    releasedAt: '2026-09-12',
    art: { shirt: '#0e1210', ink: '#cfe8c8', accent: '#7cff6b', motif: 'eye' },
  },
  {
    id: 'house-on-haunted-hill',
    name: 'Fiesta en la colina',
    film: 'House on Haunted Hill',
    year: 1959,
    director: 'William Castle',
    tagline: 'Sobrevive a la noche y cobra 10.000 $.',
    description:
      'Invitación a la fiesta más letal de la serie B. Tipografía de cartel original y calavera de feria.',
    priceCents: 2900,
    discountPercent: 20,
    sizes: SIZES,
    releasedAt: '2026-08-28',
    art: { shirt: '#121212', ink: '#f0ead6', accent: '#e0a526', motif: 'moon' },
  },
  {
    id: 'phantom-of-the-opera',
    name: 'Bajo la Ópera',
    film: 'El fantasma de la Ópera',
    year: 1925,
    director: 'Rupert Julian',
    tagline: 'Que caiga la máscara.',
    description:
      'Las catacumbas de París bajo una luz de candil. Edición numerada con etiqueta interior impresa.',
    priceCents: 3400,
    sizes: ['M', 'L', 'XL', 'XXL'],
    releasedAt: '2026-08-10',
    art: { shirt: '#100c10', ink: '#e8dcc8', accent: '#9b2c5a', motif: 'hand' },
  },
  {
    id: 'little-shop-of-horrors',
    name: '¡Aliméntame!',
    film: 'La tienda de los horrores',
    year: 1960,
    director: 'Roger Corman',
    tagline: 'Rodada en dos días. Hambrienta para siempre.',
    description:
      'Audrey Jr. tiene hambre. Diseño a tres tintas con verde enfermizo y rojo sangre.',
    priceCents: 3000,
    sizes: SIZES,
    releasedAt: '2026-07-22',
    art: { shirt: '#0f1110', ink: '#dfe6cf', accent: '#6fae3a', motif: 'moon' },
  },
];

/** PRNG determinista (mulberry32): la misma semilla da los mismos datos. */
function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seedProducts(db: DatabaseSync): void {
  const rand = rng(1922);
  const insert = db.prepare(`
    INSERT INTO products (id, name, film, year, director, tagline, description, price_cents,
                          discount_percent, art, is_featured, released_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  const stock = db.prepare('INSERT INTO product_stock (product_id, size, quantity) VALUES (?, ?, ?)');
  for (const p of CATALOG) {
    insert.run(
      p.id, p.name, p.film, p.year, p.director, p.tagline, p.description, p.priceCents,
      p.discountPercent ?? 0, JSON.stringify(p.art), p.featured ? 1 : 0, p.releasedAt,
    );
    for (const size of SIZES) {
      stock.run(p.id, size, p.sizes.includes(size) ? 2 + Math.floor(rand() * 24) : 0);
    }
  }
}

const FIRST = ['Lucía', 'Martín', 'Irene', 'Hugo', 'Carmen', 'Álex', 'Noa', 'Diego', 'Vera', 'Bruno', 'Elena', 'Íker', 'Julia', 'Marco', 'Sara', 'Pablo'];
const LAST = ['García', 'Romero', 'Navarro', 'Castillo', 'Ortega', 'Vidal', 'Molina', 'Herrera', 'Soler', 'Ibarra', 'Prieto', 'Campos'];

export function seedDemoOrders(db: DatabaseSync, days = 120): void {
  const rand = rng(666);
  const pick = <T,>(xs: readonly T[]) => xs[Math.floor(rand() * xs.length)];
  const insertOrder = db.prepare(`
    INSERT INTO orders (created_at, customer_name, customer_email, status, subtotal_cents,
                        shipping_cents, total_cents, is_demo)
    VALUES (?, ?, ?, ?, ?, ?, ?, 1)`);
  const insertItem = db.prepare(`
    INSERT INTO order_items (order_id, product_id, product_name, size, quantity, unit_price_cents)
    VALUES (?, ?, ?, ?, ?, ?)`);
  const now = Date.now();
  for (let d = days; d >= 0; d--) {
    const day = new Date(now - d * 86_400_000);
    const weekend = day.getUTCDay() === 0 || day.getUTCDay() === 6;
    // Tendencia creciente suave + más ventas en fin de semana.
    const expected = 1 + (days - d) / 50 + (weekend ? 1.5 : 0);
    const count = Math.floor(rand() * expected * 1.6);
    for (let n = 0; n < count; n++) {
      const at = new Date(day);
      at.setUTCHours(8 + Math.floor(rand() * 15), Math.floor(rand() * 60), Math.floor(rand() * 60));
      if (at.getTime() > now) continue;
      const items = Array.from({ length: 1 + Math.floor(rand() * rand() * 3.5) }, () => {
        const p = pick(CATALOG);
        return {
          p,
          size: pick(p.sizes),
          quantity: rand() < 0.85 ? 1 : 2,
          unit: finalPriceCents({ priceCents: p.priceCents, discountPercent: p.discountPercent ?? 0 }),
        };
      });
      const subtotal = items.reduce((s, i) => s + i.unit * i.quantity, 0);
      const shipping = subtotal >= 6000 ? 0 : 495;
      const first = pick(FIRST);
      const last = pick(LAST);
      const email = `${first}.${last}`.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
      const { lastInsertRowid } = insertOrder.run(
        at.toISOString(), `${first} ${last}`, `${email}@example.com`,
        rand() < 0.06 ? 'refunded' : 'paid', subtotal, shipping, subtotal + shipping,
      );
      for (const i of items) {
        insertItem.run(lastInsertRowid, i.p.id, i.p.name, i.size, i.quantity, i.unit);
      }
    }
  }
}
