// Pedidos: tipos y reglas compartidas por la tienda, el panel y el servidor.
import type { Size } from './product';

export const ORDER_STATUSES = ['pending', 'completed', 'cancelled'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  pending: 'Pendiente',
  completed: 'Completado',
  cancelled: 'Cancelado',
};

/**
 * Cambios de estado permitidos. Cancelar devuelve las unidades al stock y es definitivo;
 * "completado" se puede deshacer por si se marcó por error.
 */
export const ORDER_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  pending: ['completed', 'cancelled'],
  completed: ['pending', 'cancelled'],
  cancelled: [],
};

export const ORDER_FIELD_LIMITS = {
  email: 254,
  firstName: 60,
  lastName: 80,
  street: 120,
  extra: 120,
  city: 80,
  billingName: 120,
  taxId: 20,
} as const;

/** Provincias por su código INE, que coincide con las dos primeras cifras del código postal. */
export const PROVINCES = [
  'Araba/Álava', 'Albacete', 'Alicante/Alacant', 'Almería', 'Ávila', 'Badajoz', 'Illes Balears',
  'Barcelona', 'Burgos', 'Cáceres', 'Cádiz', 'Castellón/Castelló', 'Ciudad Real', 'Córdoba',
  'A Coruña', 'Cuenca', 'Girona', 'Granada', 'Guadalajara', 'Gipuzkoa', 'Huelva', 'Huesca', 'Jaén',
  'León', 'Lleida', 'La Rioja', 'Lugo', 'Madrid', 'Málaga', 'Murcia', 'Navarra', 'Ourense',
  'Asturias', 'Palencia', 'Las Palmas', 'Pontevedra', 'Salamanca', 'Santa Cruz de Tenerife',
  'Cantabria', 'Segovia', 'Sevilla', 'Soria', 'Tarragona', 'Teruel', 'Toledo', 'Valencia/València',
  'Valladolid', 'Bizkaia', 'Zamora', 'Zaragoza', 'Ceuta', 'Melilla',
] as const;
export type Province = (typeof PROVINCES)[number];

/** Código postal español: 5 cifras y prefijo de provincia 01–52. */
export const POSTAL_CODE_RE = /^(0[1-9]|[1-4]\d|5[0-2])\d{3}$/;

export function provinceFromPostalCode(postalCode: string): Province | null {
  const code = postalCode.trim();
  return POSTAL_CODE_RE.test(code) ? PROVINCES[Number(code.slice(0, 2)) - 1] : null;
}

/**
 * Teléfono en formato E.164. Sin prefijo se asume España (9 cifras que empiezan por 6, 7, 8 o 9);
 * con +XX se acepta cualquier número internacional de 8 a 15 cifras. null si no es válido.
 */
export function normalizePhone(input: string): string | null {
  let s = input.trim().replace(/[\s().-]/g, '');
  if (s.startsWith('00')) s = `+${s.slice(2)}`;
  if (s.startsWith('+34')) s = s.slice(3);
  if (/^[6789]\d{8}$/.test(s)) return `+34${s}`;
  if (/^\+[1-9]\d{7,14}$/.test(s)) return s;
  return null;
}

/** +34600111222 → "+34 600 111 222". */
export function formatPhone(e164: string): string {
  const es = /^\+34(\d{3})(\d{3})(\d{3})$/.exec(e164);
  return es ? `+34 ${es[1]} ${es[2]} ${es[3]}` : e164;
}

export interface Address {
  street: string;
  /** Piso, puerta u otros datos; puede ir vacío. */
  extra: string;
  city: string;
  province: string;
  postalCode: string;
}

export interface BillingDetails extends Address {
  /** Nombre o razón social. */
  name: string;
  /** NIF/CIF; opcional. */
  taxId: string;
}

export function addressLines(a: Address): string[] {
  return [a.street, a.extra, `${a.postalCode} ${a.city}`, `${a.province} · España`].filter((l) => l.trim());
}

export interface OrderItem {
  productId: string | null;
  productName: string;
  productFilm: string;
  size: Size;
  quantity: number;
  unitPriceCents: number;
}

/** Pedido completo: lo que ven el recibo, el correo y el panel. */
export interface Order {
  code: string;
  status: OrderStatus;
  createdAt: string;
  completedAt: string | null;
  cancelledAt: string | null;
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  phoneConsentAt: string;
  shippingAddress: Address;
  /** null = la misma que la de envío. */
  billing: BillingDetails | null;
  items: OrderItem[];
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
  /** 'simulated' mientras no haya Stripe. */
  paymentMethod: string;
  deliveryMinDays: number;
  deliveryMaxDays: number;
  emailSentAt: string | null;
  emailError: string | null;
}

/** Fila de las listas del panel (sin dirección). */
export interface OrderListItem {
  code: string;
  status: OrderStatus;
  createdAt: string;
  customerName: string;
  email: string;
  units: number;
  totalCents: number;
}

export const customerName = (o: Pick<Order, 'firstName' | 'lastName'>) => `${o.firstName} ${o.lastName}`;
