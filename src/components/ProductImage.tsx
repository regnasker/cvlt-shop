import Box from '@mui/material/Box';
import type { Product } from '../lib/product';
import ShirtArt from './ShirtArt';

interface Props {
  product: Product;
  /** Miniatura junto al nombre del producto: oculta a lectores de pantalla. */
  decorative?: boolean;
}

/** Foto subida desde el panel o, si no hay, la ilustración generada. Siempre cuadrada. */
export default function ProductImage({ product, decorative = false }: Props) {
  if (!product.image) return <ShirtArt product={product} decorative={decorative} />;
  return (
    <Box
      component="img"
      src={product.image}
      alt={decorative ? '' : `Camiseta "${product.name}"`}
      loading="lazy"
      decoding="async"
      sx={{ display: 'block', width: '100%', aspectRatio: '1 / 1', objectFit: 'cover' }}
    />
  );
}
