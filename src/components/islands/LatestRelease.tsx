import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { filmLabel, type Product } from '../../lib/product';
import Price from '../Price';
import AppProviders from '../AppProviders';
import AddToCart from '../AddToCart';
import ProductImage from '../ProductImage';

// timeZone fijo: servidor y navegador deben producir el mismo texto al hidratar.
const releaseDate = new Intl.DateTimeFormat('es-ES', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

export default function LatestRelease({ product }: { product: Product }) {
  return (
    <AppProviders>
      <Grid container spacing={{ xs: 4, md: 8 }} sx={{ alignItems: 'center' }}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Box
            sx={{
              position: 'relative',
              p: { xs: 2, md: 4 },
              background:
                'radial-gradient(circle at 50% 45%, rgba(193,18,31,0.35) 0%, rgba(193,18,31,0.08) 35%, transparent 65%)',
              animation: 'cvlt-flicker 6s infinite',
              '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
            }}
          >
            <ProductImage product={product} />
          </Box>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <Stack spacing={2.5}>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <Chip label="Última novedad" color="primary" size="small" sx={{ fontWeight: 700 }} />
              <Typography variant="overline" color="text.secondary">
                Drop del {releaseDate.format(new Date(product.releasedAt))}
              </Typography>
            </Stack>
            {product.film && (
              <Typography variant="overline" color="primary.light" sx={{ fontSize: 14 }}>
                {[filmLabel(product), product.director].filter(Boolean).join(' · ')}
              </Typography>
            )}
            <Typography variant="h1" component="h1" sx={{ fontSize: { xs: 48, md: 72 }, lineHeight: 1.12 }}>
              {product.name}
            </Typography>
            {product.tagline && (
              <Typography
                variant="h6"
                component="p"
                color="text.secondary"
                sx={{ fontStyle: 'italic', textTransform: 'none', fontFamily: 'inherit', fontWeight: 400 }}
              >
                “{product.tagline}”
              </Typography>
            )}
            <Typography color="text.secondary">{product.description}</Typography>
            <Divider />
            <Price product={product} variant="h3" />
            <Box sx={{ maxWidth: 420 }}>
              <AddToCart product={product} size="large" />
            </Box>
          </Stack>
        </Grid>
      </Grid>
    </AppProviders>
  );
}
