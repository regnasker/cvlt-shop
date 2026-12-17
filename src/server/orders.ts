import { getDb } from './db';

export type OrderStatus = 'paid' | 'refunded';

/** Resumen de un pedido para el dashboard (sin datos de contacto). */
export interface OrderSummary {
  id: number;
  createdAt: string;
  customerName: string;
  status: OrderStatus;
  totalCents: number;
  units: number;
}

export function listOrdersSince(sinceIso: string): OrderSummary[] {
  return getDb()
    .prepare(
      `SELECT o.id, o.created_at AS createdAt, o.customer_name AS customerName, o.status,
              o.total_cents AS totalCents, COALESCE(SUM(i.quantity), 0) AS units
       FROM orders o LEFT JOIN order_items i ON i.order_id = o.id
       WHERE o.created_at >= ?
       GROUP BY o.id
       ORDER BY o.created_at DESC`,
    )
    .all(sinceIso) as unknown as OrderSummary[];
}

export function hasDemoOrders(): boolean {
  return getDb().prepare('SELECT 1 FROM orders WHERE is_demo = 1 LIMIT 1').get() !== undefined;
}
