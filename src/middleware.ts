import { defineMiddleware } from 'astro:middleware';
import { isAdmin } from './server/auth';

const PUBLIC_ADMIN_PATHS = new Set(['/cvltist/login', '/cvltist/login/']);

/** Protege las páginas del panel. Las acciones se protegen en cada handler (requireAdmin). */
export const onRequest = defineMiddleware(async (context, next) => {
  const { pathname } = context.url;
  const isAdminPage = pathname === '/cvltist' || pathname.startsWith('/cvltist/');
  if (isAdminPage && !PUBLIC_ADMIN_PATHS.has(pathname) && !(await isAdmin(context))) {
    return context.redirect(`/cvltist/login?next=${encodeURIComponent(pathname)}`);
  }
  const response = await next();
  // El recibo (/pedido/<token>) lleva datos personales y el token es la llave: ni caché, ni
  // buscadores, ni Referer hacia otras webs.
  const isReceipt = pathname.startsWith('/pedido/');
  if (isAdminPage || isReceipt) {
    response.headers.set('Cache-Control', 'no-store');
    response.headers.set('X-Robots-Tag', 'noindex');
  }
  if (isReceipt) response.headers.set('Referrer-Policy', 'no-referrer');
  return response;
});
