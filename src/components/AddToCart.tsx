import { useState } from 'react';
import Button from '@mui/material/Button';
import Snackbar from '@mui/material/Snackbar';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import AddShoppingCartIcon from '@mui/icons-material/AddShoppingCart';
import type { Product, Size } from '../data/products';
import { addToCart } from '../stores/cart';

interface Props {
  product: Product;
  size?: 'small' | 'large';
}

/** Selector de talla + botón "Añadir" con confirmación. */
export default function AddToCart({ product, size = 'small' }: Props) {
  const [selected, setSelected] = useState<Size | null>(
    product.sizes.includes('M') ? 'M' : product.sizes[0],
  );
  const [open, setOpen] = useState(false);

  const handleAdd = () => {
    if (!selected) return;
    addToCart(product.id, selected);
    setOpen(true);
  };

  return (
    <Stack spacing={size === 'large' ? 2.5 : 1.5}>
      <ToggleButtonGroup
        exclusive
        size="small"
        value={selected}
        onChange={(_, value: Size | null) => value && setSelected(value)}
        aria-label="Talla"
      >
        {product.sizes.map((s) => (
          <ToggleButton key={s} value={s} sx={{ flex: 1, py: size === 'large' ? 1 : 0.5 }}>
            {s}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>
      <Button
        variant="contained"
        size={size}
        startIcon={<AddShoppingCartIcon />}
        onClick={handleAdd}
        disabled={!selected}
        fullWidth
      >
        Añadir a la cesta
      </Button>
      <Snackbar
        open={open}
        autoHideDuration={2500}
        onClose={() => setOpen(false)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          severity="success"
          variant="filled"
          onClose={() => setOpen(false)}
          action={
            <Button color="inherit" size="small" href="/checkout">
              Ver cesta
            </Button>
          }
        >
          {product.name} · talla {selected} añadida
        </Alert>
      </Snackbar>
    </Stack>
  );
}
