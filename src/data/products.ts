// Catálogo estático. Todas las películas son clásicos de terror de dominio público
// (al menos en EE. UU.); revisar derechos por país antes de vender.
// Cuando haya backend/CMS, sustituir este módulo manteniendo la misma API.

export const SIZES = ['S', 'M', 'L', 'XL', 'XXL'] as const;
export type Size = (typeof SIZES)[number];

export type Motif = 'moon' | 'eye' | 'spiral' | 'hand';

export interface Product {
  id: string;
  name: string;
  film: string;
  year: number;
  director: string;
  tagline: string;
  description: string;
  /** Precio en céntimos de euro (formato que usará Stripe). */
  priceCents: number;
  sizes: readonly Size[];
  /** Fecha de lanzamiento del drop (ISO). La más reciente es "la última novedad". */
  releasedAt: string;
  art: { shirt: string; ink: string; accent: string; motif: Motif };
}

export const products: Product[] = [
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

/** Catálogo ordenado de más reciente a más antiguo. */
export const productsByRelease: Product[] = [...products].sort((a, b) =>
  b.releasedAt.localeCompare(a.releasedAt),
);

export function getLatestProduct(): Product {
  return productsByRelease[0];
}

const byId = new Map(products.map((p) => [p.id, p]));

export function getProductById(id: string): Product | undefined {
  return byId.get(id);
}
