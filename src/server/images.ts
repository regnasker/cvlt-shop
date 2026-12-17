// Imágenes de producto subidas desde el panel. Se guardan en UPLOADS_DIR (fuera
// de public/, que en producción es de solo lectura) y se sirven por /uploads/*.
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { basename, join, resolve } from 'node:path';
import { UPLOADS_DIR } from 'astro:env/server';

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const TYPES = {
  jpg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  avif: 'image/avif',
} as const;
type Ext = keyof typeof TYPES;

const dir = () => resolve(UPLOADS_DIR);

/** Detecta el formato por la firma del fichero, no por el MIME que manda el navegador. */
function sniff(bytes: Uint8Array): Ext | null {
  const ascii = (from: number, to: number) => String.fromCharCode(...bytes.subarray(from, to));
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'jpg';
  if (ascii(0, 8) === '\x89PNG\r\n\x1a\n') return 'png';
  if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return 'webp';
  if (ascii(4, 8) === 'ftyp' && /^avi[fs]$/.test(ascii(8, 12))) return 'avif';
  return null;
}

export class InvalidImageError extends Error {}

/** Valida y guarda la imagen; devuelve el nombre del fichero. */
export async function saveImage(file: File, productId: string): Promise<string> {
  if (file.size > MAX_IMAGE_BYTES) throw new InvalidImageError('La imagen supera los 5 MB.');
  const bytes = new Uint8Array(await file.arrayBuffer());
  const ext = sniff(bytes);
  if (!ext) throw new InvalidImageError('Formato no admitido: usa JPG, PNG, WebP o AVIF.');
  const name = `${productId}-${randomUUID().slice(0, 8)}.${ext}`;
  await mkdir(dir(), { recursive: true });
  await writeFile(join(dir(), name), bytes);
  return name;
}

export async function deleteImage(name: string | null): Promise<void> {
  if (!name) return;
  await unlink(join(dir(), basename(name))).catch(() => {});
}

export async function readImage(name: string): Promise<{ body: Uint8Array; type: string } | null> {
  const safe = basename(name); // sin "../"
  const ext = safe.split('.').pop() as Ext;
  if (!(ext in TYPES)) return null;
  try {
    return { body: await readFile(join(dir(), safe)), type: TYPES[ext] };
  } catch {
    return null;
  }
}

export const imageUrl = (name: string | null) => (name ? `/uploads/${name}` : null);
