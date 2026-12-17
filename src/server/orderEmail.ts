// Correo de confirmación del pedido. HTML con tablas y estilos en línea (lo que entienden los
// clientes de correo) y versión de texto. Todo dato del cliente pasa por esc().
import { formatDateTime, formatPrice } from '../lib/format';
import { addressLines, customerName, formatPhone, type Order } from '../lib/order';
import { deliveryLabel } from '../lib/shipping';

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);


const C = {
  page: '#0b0a0c',
  card: '#141215',
  line: '#2a2629',
  text: '#e8e2d6',
  muted: '#a59d95',
  red: '#d9293a',
};

const delivery = (o: Order) => deliveryLabel({ minDays: o.deliveryMinDays, maxDays: o.deliveryMaxDays });

export function renderOrderEmail(order: Order, receiptUrl: string | null) {
  const subject = `Tu pedido ${order.code} · CVLT`;
  const ship = order.shippingCents === 0 ? 'Gratis' : formatPrice(order.shippingCents);
  const billing = order.billing
    ? [order.billing.name, order.billing.taxId && `NIF/CIF: ${order.billing.taxId}`, ...addressLines(order.billing)].filter(Boolean) as string[]
    : ['La misma que la de envío'];
  const shipping = [customerName(order), ...addressLines(order.shippingAddress), `Tel. ${formatPhone(order.phone)}`];

  const td = `padding:10px 0;border-bottom:1px solid ${C.line};vertical-align:top;`;
  const itemRows = order.items
    .map(
      (i) => `
      <tr>
        <td style="${td}">
          <div style="font-weight:700;color:${C.text};">${esc(i.productName)}</div>
          <div style="font-size:13px;color:${C.muted};">${esc([i.productFilm, `Talla ${i.size}`, `${i.quantity} × ${formatPrice(i.unitPriceCents)}`].filter(Boolean).join(' · '))}</div>
        </td>
        <td style="${td}text-align:right;white-space:nowrap;color:${C.text};">${formatPrice(i.unitPriceCents * i.quantity)}</td>
      </tr>`,
    )
    .join('');
  const totalRow = (label: string, value: string, strong = false) => `
      <tr>
        <td style="padding:4px 0;color:${strong ? C.text : C.muted};${strong ? 'font-size:18px;font-weight:700;' : ''}">${label}</td>
        <td style="padding:4px 0;text-align:right;color:${C.text};${strong ? 'font-size:18px;font-weight:700;' : ''}">${value}</td>
      </tr>`;
  const block = (title: string, lines: string[]) => `
      <td style="width:50%;padding:0 12px 0 0;vertical-align:top;">
        <div style="font-size:12px;letter-spacing:2px;text-transform:uppercase;color:${C.muted};margin-bottom:6px;">${title}</div>
        <div style="color:${C.text};line-height:1.5;">${lines.map(esc).join('<br>')}</div>
      </td>`;

  const html = `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:${C.page};font-family:Helvetica,Arial,sans-serif;font-size:15px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.page};">
<tr><td align="center" style="padding:32px 16px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;">
    <tr><td style="padding-bottom:20px;font-size:28px;font-weight:900;letter-spacing:4px;color:${C.text};">CVLT<span style="color:${C.red};">.</span></td></tr>
    <tr><td style="background:${C.card};border:1px solid ${C.line};padding:28px;">
      <h1 style="margin:0 0 8px;font-size:22px;color:${C.text};">Gracias por tu pedido, ${esc(order.firstName)}</h1>
      <p style="margin:0 0 20px;color:${C.muted};line-height:1.5;">Lo hemos recibido el ${esc(formatDateTime(order.createdAt))}. Guarda este código: te lo pediremos si nos escribes.</p>
      <div style="border:1px dashed ${C.red};padding:14px;text-align:center;margin-bottom:24px;">
        <div style="font-size:12px;letter-spacing:2px;text-transform:uppercase;color:${C.muted};">Código de pedido</div>
        <div style="font-size:26px;font-weight:700;letter-spacing:3px;color:${C.text};font-family:'Courier New',monospace;">${esc(order.code)}</div>
      </div>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${itemRows}</table>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:12px;">
        ${totalRow('Subtotal', formatPrice(order.subtotalCents))}
        ${totalRow('Envío', ship)}
        ${totalRow('Total', formatPrice(order.totalCents), true)}
      </table>
      <p style="margin:20px 0 0;padding:12px;background:${C.page};color:${C.muted};font-size:13px;line-height:1.5;">
        Pago de prueba: el cobro con Stripe aún no está activo, así que no se te ha cargado nada.
      </p>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:24px;"><tr>
        ${block('Envío', shipping)}
        ${block('Facturación', billing)}
      </tr></table>
      <p style="margin:24px 0 0;color:${C.text};">${esc(delivery(order))}.</p>
      ${
        receiptUrl
          ? `<p style="margin:24px 0 0;"><a href="${esc(receiptUrl)}" style="display:inline-block;background:${C.red};color:#ffffff;text-decoration:none;font-weight:700;letter-spacing:1px;padding:12px 20px;">VER EL PEDIDO</a></p>`
          : ''
      }
    </td></tr>
    <tr><td style="padding:20px 4px;color:${C.muted};font-size:12px;line-height:1.5;">
      Recibes este correo porque se hizo un pedido en CVLT con esta dirección. Si no fuiste tú, respóndenos indicando el código ${esc(order.code)}.
    </td></tr>
  </table>
</td></tr></table>
</body></html>`;

  const text = [
    `Gracias por tu pedido, ${order.firstName}.`,
    '',
    `Código de pedido: ${order.code}`,
    `Fecha: ${formatDateTime(order.createdAt)}`,
    '',
    ...order.items.map(
      (i) => `- ${i.productName}${i.productFilm ? ` (${i.productFilm})` : ''} · talla ${i.size} · ${i.quantity} × ${formatPrice(i.unitPriceCents)} = ${formatPrice(i.unitPriceCents * i.quantity)}`,
    ),
    '',
    `Subtotal: ${formatPrice(order.subtotalCents)}`,
    `Envío: ${ship}`,
    `Total: ${formatPrice(order.totalCents)}`,
    '',
    'Pago de prueba: el cobro con Stripe aún no está activo, así que no se te ha cargado nada.',
    '',
    'Envío:',
    ...shipping.map((l) => `  ${l}`),
    '',
    'Facturación:',
    ...billing.map((l) => `  ${l}`),
    '',
    `${delivery(order)}.`,
    ...(receiptUrl ? ['', `Ver el pedido: ${receiptUrl}`] : []),
  ].join('\n');

  return { subject, html, text };
}
