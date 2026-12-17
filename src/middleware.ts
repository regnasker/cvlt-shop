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
  if (isAdminPage) {
    response.headers.set('Cache-Control', 'no-store');
    response.headers.set('X-Robots-Tag', 'noindex');
  }
  return response;
});
