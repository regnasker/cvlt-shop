import { DEFAULT_SHIPPING, type ShippingSettings } from '../lib/shipping';
import { getDb } from './db';

const SHIPPING_KEY = 'shipping';

/** Portes vigentes. Si nunca se han guardado (o el JSON no es válido), los de por defecto. */
export function getShippingSettings(): ShippingSettings {
  const row = getDb().prepare('SELECT value FROM settings WHERE key = ?').get(SHIPPING_KEY) as
    | { value: string }
    | undefined;
  if (!row) return DEFAULT_SHIPPING;
  try {
    return { ...DEFAULT_SHIPPING, ...(JSON.parse(row.value) as Partial<ShippingSettings>) };
  } catch {
    return DEFAULT_SHIPPING;
  }
}

export function saveShippingSettings(settings: ShippingSettings): void {
  getDb()
    .prepare(
      `INSERT INTO settings (key, value) VALUES (?, ?)
       ON CONFLICT (key) DO UPDATE SET value = excluded.value,
         updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`,
    )
    .run(SHIPPING_KEY, JSON.stringify(settings));
}
