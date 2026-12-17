// Cálculos del dashboard a partir de los pedidos. Funciones puras: el servidor
// y el navegador obtienen exactamente los mismos números (sin desajustes al hidratar).

import type { OrderListItem } from '../../lib/order';

/** Pendientes y completados cuentan como venta; los cancelados, como devolución. */
export type SaleRow = OrderListItem;
const isSale = (r: SaleRow) => r.status !== 'cancelled';

import { SHOP_TIME_ZONE } from '../../lib/format';

/** Los días se cuentan en hora de España, no en la del navegador. */
export { SHOP_TIME_ZONE };

const dayKeyFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: SHOP_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** 'YYYY-MM-DD' del día (en Madrid) en que ocurrió el instante. */
export const dayKey = (iso: string | Date) => dayKeyFormat.format(new Date(iso));

/** Los `count` días que terminan en `lastKey`, de más antiguo a más reciente. */
function daysEndingAt(lastKey: string, count: number, offset = 0): string[] {
  const [y, m, d] = lastKey.split('-').map(Number);
  return Array.from({ length: count }, (_, i) =>
    new Date(Date.UTC(y, m - 1, d - offset - (count - 1 - i))).toISOString().slice(0, 10),
  );
}

export interface PeriodTotals {
  grossCents: number;
  refundedCents: number;
  netCents: number;
  paidOrders: number;
  refundedOrders: number;
  units: number;
  avgTicketCents: number;
}

function totals(rows: SaleRow[]): PeriodTotals {
  const paid = rows.filter(isSale);
  const refunded = rows.filter((r) => !isSale(r));
  const grossCents = rows.reduce((s, r) => s + r.totalCents, 0);
  const refundedCents = refunded.reduce((s, r) => s + r.totalCents, 0);
  const netCents = grossCents - refundedCents;
  return {
    grossCents,
    refundedCents,
    netCents,
    paidOrders: paid.length,
    refundedOrders: refunded.length,
    units: paid.reduce((s, r) => s + r.units, 0),
    avgTicketCents: paid.length ? Math.round(netCents / paid.length) : 0,
  };
}

export interface DayPoint {
  day: string;
  netCents: number;
  orders: number;
}

export interface PeriodStats {
  current: PeriodTotals;
  previous: PeriodTotals;
  daily: DayPoint[];
  /** Pedidos del periodo, del más reciente al más antiguo. */
  sales: SaleRow[];
}

/** Estadísticas de los últimos `days` días (hoy incluido) frente a los `days` anteriores. */
export function periodStats(rows: SaleRow[], days: number, now: string): PeriodStats {
  const today = dayKey(now);
  const currentDays = daysEndingAt(today, days);
  const previousDays = new Set(daysEndingAt(today, days, days));
  const inCurrent = new Set(currentDays);

  const byDay = new Map(currentDays.map((d) => [d, { day: d, netCents: 0, orders: 0 }]));
  const current: SaleRow[] = [];
  const previous: SaleRow[] = [];
  for (const row of rows) {
    const key = dayKey(row.createdAt);
    if (inCurrent.has(key)) {
      current.push(row);
      if (isSale(row)) {
        const point = byDay.get(key)!;
        point.netCents += row.totalCents;
        point.orders += 1;
      }
    } else if (previousDays.has(key)) {
      previous.push(row);
    }
  }
  current.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return { current: totals(current), previous: totals(previous), daily: [...byDay.values()], sales: current };
}

/** Variación relativa; null si no hay base con la que comparar. */
export function change(current: number, previous: number): number | null {
  return previous === 0 ? null : (current - previous) / previous;
}
