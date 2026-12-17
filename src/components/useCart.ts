import { useEffect, useMemo, useState } from 'react';
import { useStore } from '@nanostores/react';
import type { Product } from '../lib/product';
import { $cart, resolveLines, type ResolvedCartLine } from '../stores/cart';

/**
 * El servidor no conoce localStorage, así que renderiza el carrito vacío.
 * Hasta montar en el cliente devolvemos también vacío para que la hidratación
 * coincida; después se muestran las líneas guardadas.
 */
export function useCart(catalog: readonly Product[]): { lines: ResolvedCartLine[]; ready: boolean } {
  const raw = useStore($cart);
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const lines = useMemo(() => (ready ? resolveLines(raw, catalog) : []), [raw, ready, catalog]);
  return { lines, ready };
}
