// Estado del carrito compartido entre islas de React (Astro no permite Context
// entre islas). Persistido en localStorage y sincronizado entre pestañas.
import { persistentJSON } from '@nanostores/persistent';
import { getProductById, type Product, type Size } from '../data/products';

export const MAX_QUANTITY = 10;
export const FREE_SHIPPING_FROM_CENTS = 6000;
export const SHIPPING_CENTS = 495;

/** Solo guardamos referencias: el precio siempre se lee del catálogo. */
export interface CartLine {
  productId: string;
  size: Size;
  quantity: number;
}

export interface ResolvedCartLine extends CartLine {
  key: string;
  product: Product;
  lineTotalCents: number;
}

export const $cart = persistentJSON<CartLine[]>('cvlt-cart', []);

export const lineKey = (productId: string, size: Size) => `${productId}:${size}`;

const clamp = (n: number) => Math.min(MAX_QUANTITY, Math.max(1, n));

export function addToCart(productId: string, size: Size, quantity = 1): void {
  const lines = $cart.get();
  const existing = lines.find((l) => l.productId === productId && l.size === size);
  if (existing) {
    $cart.set(
      lines.map((l) => (l === existing ? { ...l, quantity: clamp(l.quantity + quantity) } : l)),
    );
  } else {
    $cart.set([...lines, { productId, size, quantity: clamp(quantity) }]);
  }
}

export function setQuantity(key: string, quantity: number): void {
  $cart.set(
    $cart.get().map((l) =>
      lineKey(l.productId, l.size) === key ? { ...l, quantity: clamp(quantity) } : l,
    ),
  );
}

/** Cambia la talla de una línea; si ya existe esa talla, fusiona cantidades. */
export function changeSize(key: string, size: Size): void {
  const lines = $cart.get();
  const line = lines.find((l) => lineKey(l.productId, l.size) === key);
  if (!line || line.size === size) return;
  const rest = lines.filter((l) => l !== line);
  const target = rest.find((l) => l.productId === line.productId && l.size === size);
  $cart.set(
    target
      ? rest.map((l) => (l === target ? { ...l, quantity: clamp(l.quantity + line.quantity) } : l))
      : lines.map((l) => (l === line ? { ...l, size } : l)),
  );
}

export function removeLines(keys: Iterable<string>): void {
  const drop = new Set(keys);
  $cart.set($cart.get().filter((l) => !drop.has(lineKey(l.productId, l.size))));
}

/** Une cada línea con su producto; descarta productos que ya no existen. */
export function resolveLines(lines: CartLine[]): ResolvedCartLine[] {
  return lines.flatMap((line) => {
    const product = getProductById(line.productId);
    if (!product) return [];
    return [
      {
        ...line,
        key: lineKey(line.productId, line.size),
        product,
        lineTotalCents: product.priceCents * line.quantity,
      },
    ];
  });
}

export function computeTotals(lines: ResolvedCartLine[]) {
  const itemCount = lines.reduce((n, l) => n + l.quantity, 0);
  const subtotalCents = lines.reduce((n, l) => n + l.lineTotalCents, 0);
  const shippingCents =
    itemCount === 0 || subtotalCents >= FREE_SHIPPING_FROM_CENTS ? 0 : SHIPPING_CENTS;
  return { itemCount, subtotalCents, shippingCents, totalCents: subtotalCents + shippingCents };
}
