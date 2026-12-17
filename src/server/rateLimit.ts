// Límite de peticiones en memoria (un solo proceso Node). Suficiente para frenar el abuso del
// formulario de pedido, que envía correos a la dirección que se escriba.
const hits = new Map<string, number[]>();

/** true si `key` aún puede hacer otra petición en la ventana; la anota. */
export function allow(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= max) {
    hits.set(key, recent);
    return false;
  }
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 10_000) {
    for (const [k, times] of hits) if (times.every((t) => now - t >= windowMs)) hits.delete(k);
  }
  return true;
}
