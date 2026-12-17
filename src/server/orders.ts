// Pedidos. placeOrder() es el punto en que entrará Stripe: hoy el pago se simula y el
// pedido se registra al momento; con Stripe, esto mismo lo hará el webhook al confirmarse el cobro.
import { randomBytes, randomInt } from 'node:crypto';
import {
  ORDER_TRANSITIONS,
  customerName,
  type Address,
  type BillingDetails,
  type Order,
  type OrderItem,
  type OrderListItem,
  type OrderStatus,
} from '../lib/order';
import { MAX_QUANTITY, finalPriceCents, type Size } from '../lib/product';
import { shippingCents } from '../lib/shipping';
import { getDb, transaction } from './db';
import { getProduct } from './products';
import { getShippingSettings } from './settings';

export interface OrderLineInput {
  productId: string;
  size: Size;
  quantity: number;
}

export interface NewOrder {
  lines: OrderLineInput[];
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  shippingAddress: Address;
  billing: BillingDetails | null;
}

/** El pedido no se puede crear tal cual (stock, productos retirados…). Mensaje para el cliente. */
export class OrderRejectedError extends Error {}

// Sin 0/O ni 1/I/L: el código se dicta por teléfono.
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const newCode = () =>
  `CVLT-${Array.from({ length: 6 }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join('')}`;
const newToken = () => randomBytes(18).toString('base64url');

/** Junta líneas repetidas (mismo producto y talla). */
function mergeLines(lines: OrderLineInput[]): OrderLineInput[] {
  const merged = new Map<string, OrderLineInput>();
  for (const l of lines) {
    const key = `${l.productId}:${l.size}`;
    const prev = merged.get(key);
    merged.set(key, prev ? { ...prev, quantity: prev.quantity + l.quantity } : { ...l });
  }
  return [...merged.values()];
}

/**
 * Crea el pedido con precios, portes y stock leídos de la base (nunca del navegador) y
 * descuenta las unidades, todo en una transacción. Devuelve el pedido guardado y su token.
 */
export function placeOrder(input: NewOrder): { order: Order; token: string } {
  const db = getDb();
  return transaction(() => {
    const shipping = getShippingSettings();
    const problems: string[] = [];
    const items: OrderItem[] = [];

    for (const line of mergeLines(input.lines)) {
      const product = getProduct(line.productId);
      if (!product) {
        problems.push('Una de las camisetas ya no está a la venta.');
        continue;
      }
      const available = product.stock[line.size] ?? 0;
      if (available === 0) problems.push(`${product.name}: la talla ${line.size} se ha agotado.`);
      else if (line.quantity > available)
        problems.push(`${product.name}: solo quedan ${available} en talla ${line.size}.`);
      else if (line.quantity > MAX_QUANTITY)
        problems.push(`${product.name}: máximo ${MAX_QUANTITY} unidades por talla.`);
      items.push({
        productId: product.id,
        productName: product.name,
        productFilm: product.film,
        size: line.size,
        quantity: line.quantity,
        unitPriceCents: finalPriceCents(product),
      });
    }
    if (problems.length) throw new OrderRejectedError(problems.join(' '));

    const units = items.reduce((n, i) => n + i.quantity, 0);
    const subtotal = items.reduce((n, i) => n + i.unitPriceCents * i.quantity, 0);
    const ship = shippingCents(subtotal, units, shipping);
    const now = new Date().toISOString();
    const token = newToken();
    let code = newCode();
    while (db.prepare('SELECT 1 FROM orders WHERE code = ?').get(code)) code = newCode();

    const { lastInsertRowid: orderId } = db
      .prepare(
        `INSERT INTO orders (code, access_token, status, created_at, email, first_name, last_name,
           phone, phone_consent_at, ship_street, ship_extra, ship_city, ship_province, ship_postal_code,
           billing, subtotal_cents, shipping_cents, total_cents, delivery_min_days, delivery_max_days,
           payment_method)
         VALUES (?, ?, 'pending', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'simulated')`,
      )
      .run(
        code, token, now, input.email, input.firstName, input.lastName, input.phone, now,
        input.shippingAddress.street, input.shippingAddress.extra, input.shippingAddress.city,
        input.shippingAddress.province, input.shippingAddress.postalCode,
        input.billing ? JSON.stringify(input.billing) : null,
        subtotal, ship, subtotal + ship, shipping.minDays, shipping.maxDays,
      );

    const insertItem = db.prepare(
      `INSERT INTO order_items (order_id, product_id, product_name, product_film, size, quantity, unit_price_cents)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    );
    const takeStock = db.prepare(
      'UPDATE product_stock SET quantity = quantity - ? WHERE product_id = ? AND size = ? AND quantity >= ?',
    );
    for (const i of items) {
      insertItem.run(orderId, i.productId, i.productName, i.productFilm, i.size, i.quantity, i.unitPriceCents);
      // La transacción es IMMEDIATE, pero se comprueba igualmente: nunca stock negativo.
      if (takeStock.run(i.quantity, i.productId, i.size, i.quantity).changes !== 1) {
        throw new OrderRejectedError(`${i.productName}: ya no quedan unidades suficientes en talla ${i.size}.`);
      }
    }
    return { order: loadOrder('id = ?', orderId)!, token };
  });
}

interface OrderRow {
  id: number;
  code: string;
  status: OrderStatus;
  created_at: string;
  completed_at: string | null;
  cancelled_at: string | null;
  email: string;
  first_name: string;
  last_name: string;
  phone: string;
  phone_consent_at: string;
  ship_street: string;
  ship_extra: string;
  ship_city: string;
  ship_province: string;
  ship_postal_code: string;
  billing: string | null;
  subtotal_cents: number;
  shipping_cents: number;
  total_cents: number;
  delivery_min_days: number;
  delivery_max_days: number;
  payment_method: string;
  email_sent_at: string | null;
  email_error: string | null;
}

function loadOrder(where: 'id = ?' | 'code = ?' | 'access_token = ?', value: unknown): Order | null {
  const db = getDb();
  const row = db.prepare(`SELECT * FROM orders WHERE ${where}`).get(value as string) as OrderRow | undefined;
  if (!row) return null;
  const items = db
    .prepare(
      `SELECT product_id AS productId, product_name AS productName, product_film AS productFilm,
              size, quantity, unit_price_cents AS unitPriceCents
       FROM order_items WHERE order_id = ? ORDER BY id`,
    )
    .all(row.id) as unknown as OrderItem[];
  return {
    code: row.code,
    status: row.status,
    createdAt: row.created_at,
    completedAt: row.completed_at,
    cancelledAt: row.cancelled_at,
    email: row.email,
    firstName: row.first_name,
    lastName: row.last_name,
    phone: row.phone,
    phoneConsentAt: row.phone_consent_at,
    shippingAddress: {
      street: row.ship_street,
      extra: row.ship_extra,
      city: row.ship_city,
      province: row.ship_province,
      postalCode: row.ship_postal_code,
    },
    billing: row.billing ? (JSON.parse(row.billing) as BillingDetails) : null,
    items: items.map((i) => ({ ...i })),
    subtotalCents: row.subtotal_cents,
    shippingCents: row.shipping_cents,
    totalCents: row.total_cents,
    paymentMethod: row.payment_method,
    deliveryMinDays: row.delivery_min_days,
    deliveryMaxDays: row.delivery_max_days,
    emailSentAt: row.email_sent_at,
    emailError: row.email_error,
  };
}

/** Para el recibo público: solo con el token secreto, nunca con el código. */
export const getOrderByToken = (token: string) =>
  /^[\w-]{20,40}$/.test(token) ? loadOrder('access_token = ?', token) : null;

export const getOrderByCode = (code: string) => loadOrder('code = ?', code.toUpperCase());

export function getOrderToken(code: string): string | null {
  const row = getDb().prepare('SELECT access_token AS t FROM orders WHERE code = ?').get(code) as
    | { t: string }
    | undefined;
  return row?.t ?? null;
}

const LIST_SELECT = `
  SELECT o.code, o.status, o.created_at AS createdAt, o.first_name AS firstName, o.last_name AS lastName,
         o.email, o.total_cents AS totalCents, COALESCE(SUM(i.quantity), 0) AS units
  FROM orders o LEFT JOIN order_items i ON i.order_id = o.id`;

type ListRow = Omit<OrderListItem, 'customerName'> & { firstName: string; lastName: string };
const toListItem = ({ firstName, lastName, ...r }: ListRow): OrderListItem => ({
  ...r,
  customerName: customerName({ firstName, lastName }),
});

/** Panel: todos los pedidos, del más reciente al más antiguo. */
export function listOrders(limit = 2000): OrderListItem[] {
  return (
    getDb()
      .prepare(`${LIST_SELECT} GROUP BY o.id ORDER BY o.created_at DESC LIMIT ?`)
      .all(limit) as unknown as ListRow[]
  ).map(toListItem);
}

/** Dashboard: pedidos desde una fecha. */
export function listOrdersSince(sinceIso: string): OrderListItem[] {
  return (
    getDb()
      .prepare(`${LIST_SELECT} WHERE o.created_at >= ? GROUP BY o.id ORDER BY o.created_at DESC`)
      .all(sinceIso) as unknown as ListRow[]
  ).map(toListItem);
}

/**
 * Cambia el estado si la transición está permitida. Cancelar devuelve las unidades al stock
 * (si el producto sigue existiendo).
 */
export function setOrderStatus(code: string, next: OrderStatus): Order | null {
  const db = getDb();
  return transaction(() => {
    const row = db.prepare('SELECT id, status FROM orders WHERE code = ?').get(code) as
      | { id: number; status: OrderStatus }
      | undefined;
    if (!row) return null;
    if (!ORDER_TRANSITIONS[row.status].includes(next)) {
      throw new OrderRejectedError('Ese cambio de estado no está permitido.');
    }
    const now = new Date().toISOString();
    db.prepare(
      `UPDATE orders SET status = ?,
         completed_at = CASE ? WHEN 'completed' THEN ? WHEN 'pending' THEN NULL ELSE completed_at END,
         cancelled_at = CASE ? WHEN 'cancelled' THEN ? ELSE cancelled_at END
       WHERE id = ?`,
    ).run(next, next, now, next, now, row.id);
    if (next === 'cancelled') {
      db.prepare(
        `UPDATE product_stock SET quantity = product_stock.quantity + i.quantity
         FROM order_items i
         WHERE i.order_id = ? AND product_stock.product_id = i.product_id AND product_stock.size = i.size`,
      ).run(row.id);
    }
    return loadOrder('id = ?', row.id);
  });
}

export function recordEmailResult(code: string, error: string | null): void {
  getDb()
    .prepare('UPDATE orders SET email_sent_at = ?, email_error = ? WHERE code = ?')
    .run(error ? null : new Date().toISOString(), error, code);
}
