// Acceso al panel /cvltist: una contraseña (ADMIN_PASSWORD) y la sesión de Astro.
import { createHash, timingSafeEqual } from 'node:crypto';
import { ADMIN_PASSWORD } from 'astro:env/server';
import { ActionError } from 'astro:actions';
import type { APIContext } from 'astro';

const SESSION_KEY = 'cvltAdmin';
const digest = (s: string) => createHash('sha256').update(s).digest();

export function checkPassword(candidate: string): boolean {
  return timingSafeEqual(digest(candidate), digest(ADMIN_PASSWORD));
}

export async function isAdmin(ctx: Pick<APIContext, 'session'>): Promise<boolean> {
  return (await ctx.session?.get(SESSION_KEY)) === true;
}

export async function signIn(ctx: Pick<APIContext, 'session'>): Promise<void> {
  // Nuevo id de sesión al autenticarse (evita fijación de sesión).
  await ctx.session?.regenerate();
  ctx.session?.set(SESSION_KEY, true);
}

export function signOut(ctx: Pick<APIContext, 'session'>): void {
  ctx.session?.destroy();
}

/** Para las acciones del panel: el middleware no protege /_actions. */
export async function requireAdmin(ctx: Pick<APIContext, 'session'>): Promise<void> {
  if (!(await isAdmin(ctx))) {
    throw new ActionError({ code: 'UNAUTHORIZED', message: 'Sesión caducada. Vuelve a entrar.' });
  }
}

/** Solo rutas internas del panel como destino tras el login (sin open redirect). */
export function safeNext(next: string | null | undefined): string {
  return next && /^\/cvltist(\/[\w\-/]*)?$/.test(next) ? next : '/cvltist';
}
