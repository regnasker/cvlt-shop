// Recibo del pedido en PDF (A4, fondo claro para imprimir). Usa las fuentes de la web (Inter y
// Anton de @fontsource) en lugar de las estándar del PDF, que solo cubren Latin-1: cada texto se
// parte en tramos según el subconjunto (latin, latin-ext, cirílico…) que tiene sus glifos, así un
// nombre como «Ștefan» o «Łukasz» sale bien.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import PDFDocument from 'pdfkit';
import { formatDateTime, formatPrice } from '../lib/format';
import { addressLines, customerName, formatPhone, type Order } from '../lib/order';
import { deliveryLabel } from '../lib/shipping';

const require = createRequire(import.meta.url);

type Family = 'body' | 'bold' | 'display';
const FAMILIES: Record<Family, [pkg: string, weight: number]> = {
  body: ['inter', 400],
  bold: ['inter', 700],
  display: ['anton', 400],
};

interface Subset {
  key: string;
  data: Buffer;
  ranges: [number, number][];
}

/** Subconjuntos de una fuente, leídos del CSS de @fontsource (url + unicode-range); latin primero. */
function loadSubsets(pkg: string, weight: number): Subset[] {
  const css = require.resolve(`@fontsource/${pkg}/${weight}`);
  const files = join(dirname(css), 'files');
  const subsets = readFileSync(css, 'utf8')
    .split('@font-face')
    .slice(1)
    .flatMap((block) => {
      const file = /url\(\.\/files\/([\w-]+)\.woff2\)/.exec(block)?.[1];
      const range = /unicode-range:\s*([^;]+);/.exec(block)?.[1];
      if (!file || !range) return [];
      const ranges = range.split(',').map((r): [number, number] => {
        const [a, b = a] = r.trim().replace(/^U\+/i, '').split('-');
        return [parseInt(a, 16), parseInt(b, 16)];
      });
      // pdfkit lee WOFF (zlib) pero no WOFF2.
      return [{ key: file, data: readFileSync(join(files, `${file}.woff`)), ranges }];
    });
  const rank = (s: Subset) => (s.key.includes('-latin-ext-') ? 1 : s.key.includes('-latin-') ? 0 : 2);
  return subsets.sort((a, b) => rank(a) - rank(b));
}

let fonts: Record<Family, Subset[]> | undefined;
const getFonts = () =>
  (fonts ??= Object.fromEntries(
    Object.entries(FAMILIES).map(([family, [pkg, weight]]) => [family, loadSubsets(pkg, weight)]),
  ) as Record<Family, Subset[]>);

/** Tramos consecutivos de texto que puede pintar un mismo subconjunto. */
function runs(family: Family, text: string): { subset: Subset; text: string }[] {
  const subsets = getFonts()[family];
  const pick = (cp: number) =>
    subsets.find((s) => s.ranges.some(([a, b]) => cp >= a && cp <= b)) ?? subsets[0];
  const out: { subset: Subset; text: string }[] = [];
  for (const ch of text.normalize('NFC')) {
    const subset = pick(ch.codePointAt(0)!);
    const last = out.at(-1);
    if (last?.subset === subset) last.text += ch;
    else out.push({ subset, text: ch });
  }
  return out;
}

const C = { ink: '#141215', muted: '#6b6460', line: '#d9d4ce', soft: '#f3f0ec', red: '#c1121f' };
const PAGE = { width: 595.28, height: 841.89, margin: 50 };
const CONTENT = PAGE.width - PAGE.margin * 2;

type TextOptions = PDFKit.Mixins.TextOptions;

export async function renderReceiptPdf(order: Order): Promise<Buffer> {
  const all = getFonts();
  const doc = new PDFDocument({
    size: 'A4',
    margin: PAGE.margin,
    bufferPages: true,
    // Fuente inicial propia: así pdfkit no carga sus fuentes estándar.
    font: all.body[0].data as unknown as string,
    info: { Title: `Pedido ${order.code} · CVLT`, Author: 'CVLT', Subject: 'Justificante de pedido' },
  });
  for (const subsets of Object.values(all)) for (const s of subsets) doc.registerFont(s.key, s.data);

  const chunks: Buffer[] = [];
  doc.on('data', (c: Buffer) => chunks.push(c));
  const done = new Promise<Buffer>((resolve, reject) => {
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
  });

  /** Escribe texto cambiando de fuente por tramos. Con x/y se coloca; sin ellos sigue el flujo. */
  const write = (family: Family, size: number, color: string, text: string, x?: number, y?: number, opts: TextOptions = {}) => {
    doc.fontSize(size).fillColor(color);
    const parts = runs(family, text);
    parts.forEach((part, i) => {
      doc.font(part.subset.key);
      const o = { ...opts, continued: i < parts.length - 1 || Boolean(opts.continued) };
      if (i === 0 && x !== undefined) doc.text(part.text, x, y, o);
      else doc.text(part.text, o);
    });
  };
  const height = (family: Family, size: number, text: string, width: number) => {
    doc.font(runs(family, text)[0]?.subset.key ?? all[family][0].key).fontSize(size);
    return doc.heightOfString(text, { width });
  };
  const rule = (y: number, color = C.line) =>
    doc.moveTo(PAGE.margin, y).lineTo(PAGE.width - PAGE.margin, y).lineWidth(0.75).strokeColor(color).stroke();

  // ── Cabecera ────────────────────────────────────────────
  const top = PAGE.margin;
  write('display', 34, C.ink, 'CVLT', PAGE.margin, top - 6, { continued: true, lineBreak: false });
  write('display', 34, C.red, '.', undefined, undefined, { lineBreak: false });
  write('body', 8, C.muted, 'CAMISETAS DE CINE DE CULTO', PAGE.margin, top + 42, { characterSpacing: 1.5 });

  const right = { x: PAGE.width / 2, width: CONTENT / 2 };
  const status = { pending: 'En preparación', completed: 'Completado', cancelled: 'Cancelado' }[order.status];
  write('body', 8, C.muted, 'JUSTIFICANTE DE PEDIDO', right.x, top, { width: right.width, align: 'right', characterSpacing: 1.5 });
  write('bold', 18, C.ink, order.code, right.x, top + 13, { width: right.width, align: 'right', characterSpacing: 1 });
  write('body', 9.5, C.muted, formatDateTime(order.createdAt), right.x, top + 37, { width: right.width, align: 'right' });
  write('body', 9.5, C.muted, `Estado: ${status}`, right.x, top + 51, { width: right.width, align: 'right' });

  let y = top + 76;
  rule(y, C.ink);
  y += 16;

  // ── Avisos ──────────────────────────────────────────────
  const notice = (text: string, color: string) => {
    const h = height('body', 9.5, text, CONTENT - 24) + 16;
    doc.rect(PAGE.margin, y, CONTENT, h).fill(C.soft);
    doc.rect(PAGE.margin, y, 3, h).fill(color);
    write('body', 9.5, C.ink, text, PAGE.margin + 14, y + 8, { width: CONTENT - 24 });
    y += h + 14;
  };
  if (order.status === 'cancelled' && order.cancelledAt) {
    notice(`Pedido cancelado el ${formatDateTime(order.cancelledAt)}.`, C.red);
  }
  if (order.paymentMethod === 'simulated') {
    notice('Pago de prueba: el cobro con Stripe aún no está activo, así que no se ha cargado ningún importe.', C.muted);
  }

  // ── Direcciones ─────────────────────────────────────────
  const colW = CONTENT / 2 - 12;
  const shipping = [
    customerName(order),
    ...addressLines(order.shippingAddress),
    `Tel. ${formatPhone(order.phone)}`,
    order.email,
  ];
  const billing = order.billing
    ? [order.billing.name, ...(order.billing.taxId ? [`NIF/CIF: ${order.billing.taxId}`] : []), ...addressLines(order.billing)]
    : [customerName(order), 'La misma dirección que la de envío.'];
  const block = (title: string, lines: string[], x: number) => {
    write('body', 8, C.muted, title, x, y, { characterSpacing: 1.5 });
    let ly = y + 14;
    for (const line of lines) {
      write('body', 10, C.ink, line, x, ly, { width: colW });
      ly += height('body', 10, line, colW) + 2;
    }
    return ly;
  };
  y = Math.max(block('ENVÍO', shipping, PAGE.margin), block('FACTURACIÓN', billing, PAGE.margin + colW + 24)) + 18;

  // ── Artículos ───────────────────────────────────────────
  const cols = [
    { title: 'CAMISETA', x: PAGE.margin, width: 245, align: 'left' as const },
    { title: 'TALLA', x: PAGE.margin + 255, width: 45, align: 'left' as const },
    { title: 'UDS.', x: PAGE.margin + 300, width: 35, align: 'right' as const },
    { title: 'PRECIO', x: PAGE.margin + 345, width: 70, align: 'right' as const },
    { title: 'TOTAL', x: PAGE.margin + 425, width: CONTENT - 425, align: 'right' as const },
  ];
  const tableHeader = () => {
    for (const c of cols) write('body', 8, C.muted, c.title, c.x, y, { width: c.width, align: c.align, characterSpacing: 1.2 });
    y += 14;
    rule(y, C.ink);
    y += 8;
  };
  const bottom = PAGE.height - PAGE.margin - 30; // deja sitio al pie
  tableHeader();
  for (const item of order.items) {
    const sub = item.productFilm;
    const rowH = height('bold', 10, item.productName, cols[0].width) + (sub ? height('body', 8.5, sub, cols[0].width) + 2 : 0) + 12;
    if (y + rowH > bottom) {
      doc.addPage();
      y = PAGE.margin;
      tableHeader();
    }
    write('bold', 10, C.ink, item.productName, cols[0].x, y, { width: cols[0].width });
    if (sub) write('body', 8.5, C.muted, sub, cols[0].x, y + height('bold', 10, item.productName, cols[0].width) + 2, { width: cols[0].width });
    write('body', 10, C.ink, item.size, cols[1].x, y, { width: cols[1].width });
    write('body', 10, C.ink, String(item.quantity), cols[2].x, y, { width: cols[2].width, align: 'right' });
    write('body', 10, C.ink, formatPrice(item.unitPriceCents), cols[3].x, y, { width: cols[3].width, align: 'right' });
    write('bold', 10, C.ink, formatPrice(item.unitPriceCents * item.quantity), cols[4].x, y, { width: cols[4].width, align: 'right' });
    y += rowH;
    rule(y - 6);
  }

  // ── Totales ─────────────────────────────────────────────
  if (y + 110 > bottom) {
    doc.addPage();
    y = PAGE.margin;
  }
  y += 8;
  const tx = PAGE.margin + 255;
  const tw = CONTENT - 255;
  const totalRow = (label: string, value: string, strong = false) => {
    const size = strong ? 13 : 10;
    write(strong ? 'bold' : 'body', size, strong ? C.ink : C.muted, label, tx, y, { width: tw / 2 });
    write('bold', size, C.ink, value, tx + tw / 2, y, { width: tw / 2, align: 'right' });
    y += size + 8;
  };
  totalRow('Subtotal', formatPrice(order.subtotalCents));
  totalRow('Envío', order.shippingCents === 0 ? 'Gratis' : formatPrice(order.shippingCents));
  doc.moveTo(tx, y - 2).lineTo(PAGE.width - PAGE.margin, y - 2).lineWidth(0.75).strokeColor(C.ink).stroke();
  y += 6;
  totalRow('Total', formatPrice(order.totalCents), true);

  write('body', 10, C.ink, `${deliveryLabel({ minDays: order.deliveryMinDays, maxDays: order.deliveryMaxDays })} desde la fecha del pedido.`, PAGE.margin, y + 20, { width: CONTENT });

  // ── Pie en cada página ──────────────────────────────────
  const range = doc.bufferedPageRange();
  for (let i = range.start; i < range.start + range.count; i++) {
    doc.switchToPage(i);
    doc.page.margins.bottom = 0; // escribir bajo el margen sin que pdfkit abra otra página
    const fy = PAGE.height - PAGE.margin + 8;
    doc.moveTo(PAGE.margin, fy - 8).lineTo(PAGE.width - PAGE.margin, fy - 8).lineWidth(0.5).strokeColor(C.line).stroke();
    write('body', 8, C.muted, `CVLT · ${order.code} · Justificante de pedido; no es una factura.`, PAGE.margin, fy, { width: CONTENT * 0.75, lineBreak: false });
    write('body', 8, C.muted, `Página ${i - range.start + 1} de ${range.count}`, PAGE.margin + CONTENT * 0.75, fy, { width: CONTENT * 0.25, align: 'right', lineBreak: false });
  }

  doc.end();
  return done;
}
