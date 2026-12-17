// Estado del carrito compartido entre islas de React (Astro no permite Context
// entre islas). Persistido en localStorage y sincronizado entre pestañas.
import { persistentJSON } from '@nanostores/persistent';
import { MAX_QUANTITY, finalPriceCents, type Product, type Size } from '../lib/product';
import { shippingCents, type ShippingSettings } from '../lib/shipping';

export { MAX_QUANTITY };

/** Solo guardamos referencias: precio y stock se leen siempre del catálogo. */
export interface CartLine {
  productId: string;
  size: Size;
  quantity: number;
}

export interface ResolvedCartLine extends CartLine {
  key: string;
  product: Product;
  unitPriceCents: number;
  lineTotalCents: number;
  /** Máximo que se puede pedir de esta talla (stock y tope por línea). */
  maxQuantity: number;
  /** La talla se ha agotado desde que se añadió. */
  soldOut: boolean;
  /** Había menos stock que lo guardado: la cantidad se ha recortado. */
  adjusted: boolean;
}

export const $cart = persistentJSON<CartLine[]>('cvlt-cart', []);

export const lineKey = (productId: string, size: Size) => `${productId}:${size}`;

const clamp = (n: number, max = MAX_QUANTITY) => Math.max(1, Math.min(max, MAX_QUANTITY, n));

/** `max`: unidades disponibles de esa talla. */
export function addToCart(productId: string, size: Size, max: number, quantity = 1): void {
  if (max <= 0) return;
  const lines = $cart.get();
  const existing = lines.find((l) => l.productId === productId && l.size === size);
  if (existing) {
    $cart.set(
      lines.map((l) => (l === existing ? { ...l, quantity: clamp(l.quantity + quantity, max) } : l)),
    );
  } else {
    $cart.set([...lines, { productId, size, quantity: clamp(quantity, max) }]);
  }
}

export function setQuantity(key: string, quantity: number, max: number): void {
  $cart.set(
    $cart.get().map((l) =>
      lineKey(l.productId, l.size) === key ? { ...l, quantity: clamp(quantity, max) } : l,
    ),
  );
}

/** Cambia la talla de una línea; si ya existe esa talla, fusiona cantidades. */
export function changeSize(key: string, size: Size, max: number): void {
  const lines = $cart.get();
  const line = lines.find((l) => lineKey(l.productId, l.size) === key);
  if (!line || line.size === size) return;
  const rest = lines.filter((l) => l !== line);
  const target = rest.find((l) => l.productId === line.productId && l.size === size);
  $cart.set(
    target
      ? rest.map((l) =>
          l === target ? { ...l, quantity: clamp(l.quantity + line.quantity, max) } : l,
        )
      : lines.map((l) => (l === line ? { ...l, size, quantity: clamp(l.quantity, max) } : l)),
  );
}

export function removeLines(keys: Iterable<string>): void {
  const drop = new Set(keys);
  $cart.set($cart.get().filter((l) => !drop.has(lineKey(l.productId, l.size))));
}

/** Une cada línea con su producto; descarta productos que ya no existen. */
export function resolveLines(lines: CartLine[], catalog: readonly Product[]): ResolvedCartLine[] {
  const byId = new Map(catalog.map((p) => [p.id, p]));
  return lines.flatMap((line) => {
    const product = byId.get(line.productId);
    if (!product) return [];
    const available = product.stock[line.size] ?? 0;
    const maxQuantity = Math.min(MAX_QUANTITY, available);
    const quantity = available > 0 ? Math.min(line.quantity, maxQuantity) : line.quantity;
    const unitPriceCents = finalPriceCents(product);
    return [
      {
        ...line,
        quantity,
        key: lineKey(line.productId, line.size),
        product,
        unitPriceCents,
        lineTotalCents: unitPriceCents * quantity,
        maxQuantity,
        soldOut: available === 0,
        adjusted: quantity < line.quantity,
      },
    ];
  });
}

/** Unidades que se pueden pagar (sin tallas agotadas). */
export function countItems(lines: ResolvedCartLine[]): number {
  return lines.reduce((n, l) => (l.soldOut ? n : n + l.quantity), 0);
}

/** Totales con los portes configurados en el panel (/cvltist/envio). */
export function computeTotals(lines: ResolvedCartLine[], shipping: ShippingSettings) {
  const payable = lines.filter((l) => !l.soldOut);
  const itemCount = countItems(payable);
  const subtotalCents = payable.reduce((n, l) => n + l.lineTotalCents, 0);
  const shipCents = shippingCents(subtotalCents, itemCount, shipping);
  return { itemCount, subtotalCents, shippingCents: shipCents, totalCents: subtotalCents + shipCents };
}
