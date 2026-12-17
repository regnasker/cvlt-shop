// Portes de envío: una tarifa única para todo el pedido, igual para todas las
// camisetas. Se configura en /cvltist/envio. Isomórfico: lo usan el servidor,
// el checkout y el panel.

export interface ShippingSettings {
  /** Coste del envío estándar, en céntimos. 0 = siempre gratis. */
  costCents: number;
  freeShippingEnabled: boolean;
  /** Subtotal (con descuentos) a partir del cual el envío es gratis. */
  freeFromCents: number;
  /** Plazo de entrega estimado, en días laborables. */
  minDays: number;
  maxDays: number;
}

export const DEFAULT_SHIPPING: ShippingSettings = {
  costCents: 495,
  freeShippingEnabled: true,
  freeFromCents: 6000,
  minDays: 3,
  maxDays: 5,
};

export const SHIPPING_LIMITS = {
  maxCostCents: 100_00,
  maxFreeFromCents: 1000_00,
  maxDays: 60,
} as const;

export function shippingCents(subtotalCents: number, itemCount: number, s: ShippingSettings): number {
  if (itemCount === 0) return 0;
  if (s.freeShippingEnabled && subtotalCents >= s.freeFromCents) return 0;
  return s.costCents;
}

/** Lo que falta para el envío gratis, o null si no aplica (desactivado, ya gratis o coste 0). */
export function missingForFreeShipping(subtotalCents: number, s: ShippingSettings): number | null {
  if (!s.freeShippingEnabled || s.costCents === 0 || subtotalCents >= s.freeFromCents) return null;
  return s.freeFromCents - subtotalCents;
}

export function deliveryLabel(s: Pick<ShippingSettings, 'minDays' | 'maxDays'>): string {
  const range = s.minDays === s.maxDays ? `${s.minDays}` : `${s.minDays}–${s.maxDays}`;
  return `Entrega en ${range} ${s.maxDays === 1 ? 'día laborable' : 'días laborables'}`;
}
