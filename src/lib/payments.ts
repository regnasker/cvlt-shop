// Punto de integración de la pasarela de pago.
//
// Plan para Stripe (el servidor Node ya está configurado):
//   1. Un endpoint `src/pages/api/checkout.ts` que cree una Stripe Checkout Session.
//   2. El endpoint recibe solo { productId, size, quantity } y RECALCULA precio
//      (con descuento) y stock desde la base de datos (nunca fiarse del cliente).
//   3. Devolver `session.url` y redirigir; tras el pago, retirar del carrito
//      las líneas pagadas en una página /checkout/exito.
//   4. Un webhook que, al confirmarse el pago, inserte en `orders`/`order_items`
//      (lo que ya lee el dashboard) y descuente `product_stock`.
// La UI ya consume esta función, así que solo habrá que cambiar su cuerpo.
import type { Size } from './product';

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
