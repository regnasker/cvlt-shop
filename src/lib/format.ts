const eur = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' });

export function formatPrice(cents: number): string {
  return eur.format(cents / 100);
}

/** Las ventas se fechan en hora de España, no en la del navegador ni la del servidor. */
export const SHOP_TIME_ZONE = 'Europe/Madrid';

// Fecha y hora con formateadores separados: la combinación dateStyle + timeStyle cambia entre
// versiones de ICU ("…de 2026, 0:15" frente a "…de 2026 a las 0:15") y el servidor y el
// navegador no siempre traen la misma, lo que rompe la hidratación.
const dateLong = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', year: 'numeric', timeZone: SHOP_TIME_ZONE });
const dateShort = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', year: 'numeric', timeZone: SHOP_TIME_ZONE });
const dateShortNoYear = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', timeZone: SHOP_TIME_ZONE });
const time = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: SHOP_TIME_ZONE });

/** "18 de diciembre de 2026, 00:15" (long), "18 dic 2026, 00:15" (short) o "18 dic, 00:15" (short-no-year). */
export function formatDateTime(iso: string, style: 'long' | 'short' | 'short-no-year' = 'long'): string {
  const d = new Date(iso);
  const date = style === 'long' ? dateLong : style === 'short' ? dateShort : dateShortNoYear;
  return `${date.format(d)}, ${time.format(d)}`;
}
