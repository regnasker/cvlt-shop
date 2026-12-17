import type { APIRoute } from 'astro';
import { readImage } from '../../server/images';

export const GET: APIRoute = async ({ params }) => {
  const image = params.file ? await readImage(params.file) : null;
  if (!image) return new Response('Not found', { status: 404 });
  return new Response(new Uint8Array(image.body), {
    headers: {
      'Content-Type': image.type,
      'X-Content-Type-Options': 'nosniff',
      // El nombre incluye un sufijo aleatorio: cada imagen nueva tiene URL nueva.
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
};
