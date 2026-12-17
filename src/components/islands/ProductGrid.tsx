import { useEffect, useState } from 'react';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Grid from '@mui/material/Grid';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import type { Product } from '../../data/products';
import { searchProducts } from '../../lib/search';
import AppProviders from '../AppProviders';
import ProductCard from '../ProductCard';

interface Props {
  products: Product[];
  /** id del producto que lleva la etiqueta "Novedad". */
  newestId?: string;
  /** Filtra por `?q=` de la URL (búsqueda del menú superior). */
  searchable?: boolean;
}

/** Lee `?q=` solo tras montar: el HTML estático siempre trae el catálogo completo. */
function useUrlQuery(enabled: boolean) {
  const [query, setQuery] = useState('');
  useEffect(() => {
    if (enabled) setQuery(new URLSearchParams(window.location.search).get('q')?.trim() ?? '');
  }, [enabled]);
  const clear = () => {
    const url = new URL(window.location.href);
    url.searchParams.delete('q');
    window.history.replaceState(null, '', url);
    setQuery('');
  };
  return { query, clear };
}

export default function ProductGrid({ products, newestId, searchable = false }: Props) {
  const { query, clear } = useUrlQuery(searchable);
  const visible = query ? searchProducts(query, products) : products;

  return (
    <AppProviders>
      {query && (
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', mb: 3, flexWrap: 'wrap', rowGap: 1 }}>
          <Typography color="text.secondary" aria-live="polite">
            {visible.length} {visible.length === 1 ? 'resultado' : 'resultados'} para
          </Typography>
          <Chip label={`«${query}»`} onDelete={clear} color="primary" variant="outlined" />
        </Stack>
      )}
      {visible.length === 0 ? (
        <Paper sx={{ p: 4, textAlign: 'center' }}>
          <Typography variant="h5" component="p" gutterBottom>
            Nada en la cripta
          </Typography>
          <Typography color="text.secondary" sx={{ mb: 3 }}>
            Prueba con el nombre de la película o del diseño.
          </Typography>
          <Button variant="outlined" onClick={clear}>
            Ver todas las camisetas
          </Button>
        </Paper>
      ) : (
        <Grid container spacing={3}>
          {visible.map((product) => (
            <Grid key={product.id} size={{ xs: 12, sm: 6, md: 4, lg: 3 }}>
              <ProductCard product={product} isNew={product.id === newestId} />
            </Grid>
          ))}
        </Grid>
      )}
    </AppProviders>
  );
}
