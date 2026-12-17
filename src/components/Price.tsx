import Stack from '@mui/material/Stack';
import Typography, { type TypographyProps } from '@mui/material/Typography';
import { finalPriceCents, type Product } from '../lib/product';
import { formatPrice } from '../lib/format';

interface Props {
  product: Pick<Product, 'priceCents' | 'discountPercent'>;
  variant?: TypographyProps['variant'];
}

/** Precio final; con descuento muestra también el original tachado y el porcentaje. */
export default function Price({ product, variant = 'h6' }: Props) {
  const final = finalPriceCents(product);
  return (
    <Stack direction="row" spacing={1.25} sx={{ alignItems: 'baseline', flexWrap: 'wrap' }}>
      <Typography variant={variant} component="p">
        {formatPrice(final)}
      </Typography>
      {product.discountPercent > 0 && (
        <>
          <Typography component="s" color="text.secondary" aria-label={`Antes ${formatPrice(product.priceCents)}`}>
            {formatPrice(product.priceCents)}
          </Typography>
          <Typography
            component="span"
            variant="caption"
            sx={{ fontWeight: 700, bgcolor: 'primary.main', color: 'primary.contrastText', px: 0.75, py: 0.25, borderRadius: 0.5 }}
          >
            −{product.discountPercent} %
          </Typography>
        </>
      )}
    </Stack>
  );
}
