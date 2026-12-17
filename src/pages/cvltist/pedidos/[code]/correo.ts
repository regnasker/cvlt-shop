// Vista previa del correo de confirmación (protegida por el middleware, como todo /cvltist).
import type { APIRoute } from 'astro';
import { receiptUrl } from '../../../../server/mail';
import { renderOrderEmail } from '../../../../server/orderEmail';
import { getOrderByCode, getOrderToken } from '../../../../server/orders';

export const GET: APIRoute = ({ params, url }) => {
  const order = getOrderByCode(params.code ?? '');
  if (!order) return new Response('Pedido no encontrado', { status: 404 });
  const token = getOrderToken(order.code);
  const { html } = renderOrderEmail(order, token ? receiptUrl(token, url.origin) : null);
  return new Response(html, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      // El HTML incluye texto escrito por el cliente: nada de scripts ni recursos externos.
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'",
    },
  });
};
