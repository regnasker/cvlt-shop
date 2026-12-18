// Recibo en PDF. Mismo acceso que la página del recibo: solo con el token secreto (las cabeceras
// no-store, noindex y no-referrer las pone el middleware para todo /pedido/).
import type { APIRoute } from 'astro';
import { getOrderByToken } from '../../../server/orders';
import { renderReceiptPdf } from '../../../server/receiptPdf';

export const GET: APIRoute = async ({ params }) => {
  const order = getOrderByToken(params.token ?? '');
  if (!order) return new Response('Pedido no encontrado', { status: 404 });
  const pdf = await renderReceiptPdf(order);
  return new Response(new Uint8Array(pdf), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${order.code}.pdf"`,
      'Content-Length': String(pdf.length),
    },
  });
};
