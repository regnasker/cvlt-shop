import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import Chip from '@mui/material/Chip';
import { filmLabel, type Product } from '../lib/product';
import Price from './Price';
import ProductImage from './ProductImage';
import AddToCart from './AddToCart';

export default function ProductCard({ product, isNew }: { product: Product; isNew?: boolean }) {
  return (
    <Card
      component="article"
      id={product.id}
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        // Destino de /camisetas#id desde el buscador; deja sitio a la cabecera fija.
        scrollMarginTop: 96,
        transition: 'border-color .2s, transform .2s, box-shadow .2s',
        '&:hover': { borderColor: 'primary.main', transform: 'translateY(-2px)' },
        '&:target': {
          borderColor: 'primary.main',
          boxShadow: '0 0 0 2px rgba(193, 18, 31, 0.6), 0 0 32px rgba(193, 18, 31, 0.35)',
        },
      }}
    >
      <Box
        sx={{
          position: 'relative',
          p: product.image ? 0 : 2,
          background: 'radial-gradient(circle at 50% 40%, #2a2328 0%, #0b0a0c 70%)',
        }}
      >
        {isNew && (
          <Chip
            label="Novedad"
            color="primary"
            size="small"
            sx={{ position: 'absolute', top: 12, left: 12, fontWeight: 700 }}
          />
        )}
        <ProductImage product={product} />
      </Box>
      <CardContent sx={{ display: 'flex', flexDirection: 'column', gap: 1, flexGrow: 1 }}>
        {product.film && (
          <Typography variant="overline" color="text.secondary">
            {filmLabel(product)}
          </Typography>
        )}
        <Typography variant="h6" component="h3">
          {product.name}
        </Typography>
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{
            flexGrow: 1,
            fontStyle: product.tagline ? 'italic' : 'normal',
            display: '-webkit-box',
            WebkitLineClamp: 3,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {product.tagline ? `“${product.tagline}”` : product.description}
        </Typography>
        <Box sx={{ my: 0.5 }}>
          <Price product={product} />
        </Box>
        <AddToCart product={product} />
      </CardContent>
    </Card>
  );
}
