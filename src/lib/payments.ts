// Punto de integración de la pasarela de pago.
//
// Plan para Stripe:
//   1. Añadir un adaptador SSR (p. ej. @astrojs/node) y un endpoint
//      `src/pages/api/checkout.ts` que cree una Stripe Checkout Session.
//   2. El endpoint recibe solo { productId, size, quantity } y RECALCULA los
//      precios desde el catálogo en servidor (nunca fiarse de importes del cliente).
//   3. Devolver `session.url` y redirigir; tras el pago, retirar del carrito
//      las líneas pagadas en una página /checkout/exito.
// La UI ya consume esta función, así que solo habrá que cambiar su cuerpo.
import type { Size } from '../data/products';

export interface CheckoutItem {
  productId: string;
  size: Size;
  quantity: number;
}

export type CheckoutResult =
  | { status: 'redirect'; url: string }
  | { status: 'unavailable'; message: string };

export async function startCheckout(items: CheckoutItem[]): Promise<CheckoutResult> {
  if (items.length === 0) {
    return { status: 'unavailable', message: 'No has seleccionado ninguna camiseta.' };
  }
  return {
    status: 'unavailable',
    message: 'El pago con Stripe llegará pronto. Tu selección queda guardada en este navegador.',
  };
}
