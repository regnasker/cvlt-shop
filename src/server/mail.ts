// Envío de correo. Con SMTP_URL configurada se manda por SMTP; sin ella (desarrollo) el mensaje
// se guarda como .eml en MAIL_OUTBOX_DIR para poder abrirlo con cualquier cliente de correo.
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import nodemailer, { type Transporter } from 'nodemailer';
import { MAIL_FROM, MAIL_OUTBOX_DIR, SITE_URL, SMTP_URL } from 'astro:env/server';
import type { Order } from '../lib/order';
import { renderOrderEmail } from './orderEmail';
import { getOrderToken, recordEmailResult } from './orders';

let transporter: Transporter | undefined;

function getTransporter(): Transporter {
  transporter ??= SMTP_URL
    ? nodemailer.createTransport({
        url: SMTP_URL,
        // Que un SMTP caído no deje colgada la petición minutos.
        connectionTimeout: 10_000,
        greetingTimeout: 10_000,
        socketTimeout: 20_000,
      })
    : nodemailer.createTransport({ streamTransport: true, buffer: true, newline: 'unix' });
  return transporter;
}

/**
 * Enlace al recibo para el correo. Solo con SITE_URL (o en desarrollo): la cabecera Host de la
 * petición la controla quien la envía y no debe acabar como enlace en un correo.
 */
export function receiptUrl(token: string, requestOrigin: string): string | null {
  const base = SITE_URL ?? (import.meta.env.DEV ? requestOrigin : null);
  return base ? new URL(`/pedido/${token}`, base).toString() : null;
}

/** Manda la confirmación y anota el resultado en el pedido. No lanza: un fallo de correo no anula la compra. */
export async function sendOrderEmail(order: Order, requestOrigin: string): Promise<void> {
  try {
    const token = getOrderToken(order.code);
    const { subject, html, text } = renderOrderEmail(order, token ? receiptUrl(token, requestOrigin) : null);
    const info = await getTransporter().sendMail({ from: MAIL_FROM, to: order.email, subject, html, text });
    if (!SMTP_URL) {
      const dir = resolve(MAIL_OUTBOX_DIR);
      await mkdir(dir, { recursive: true });
      const file = join(dir, `${order.code}-${Date.now()}.eml`);
      await writeFile(file, info.message as Buffer);
      console.info(`[mail] Sin SMTP_URL: correo de ${order.code} guardado en ${file}`);
    }
    recordEmailResult(order.code, null);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[mail] No se pudo enviar el correo de ${order.code}:`, message);
    recordEmailResult(order.code, message.slice(0, 500));
  }
}
