import { useState } from 'react';
import Button from '@mui/material/Button';
import Portal from '@mui/material/Portal';
import Snackbar from '@mui/material/Snackbar';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import AddShoppingCartIcon from '@mui/icons-material/AddShoppingCart';
import Typography from '@mui/material/Typography';
import { SIZES, defaultSize, type Product, type Size } from '../lib/product';
import { addToCart } from '../stores/cart';

interface Props {
  product: Product;
  size?: 'small' | 'large';
}

const LOW_STOCK = 3;

/** Selector de talla + botón "Añadir" con confirmación. Las tallas sin stock se ven pero no se pueden elegir. */
export default function AddToCart({ product, size = 'small' }: Props) {
  const [selected, setSelected] = useState<Size | null>(defaultSize(product));
  const [open, setOpen] = useState(false);
  const soldOut = selected === null;
  const left = selected ? product.stock[selected] : 0;

  const handleAdd = () => {
    if (!selected) return;
    addToCart(product.id, selected, left);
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
        {SIZES.map((s) => {
          const out = product.stock[s] === 0;
          return (
            <ToggleButton
              key={s}
              value={s}
              disabled={out}
              aria-label={out ? `Talla ${s}, agotada` : `Talla ${s}`}
              sx={{
                flex: 1,
                py: size === 'large' ? 1 : 0.5,
                '&.Mui-disabled': { textDecoration: 'line-through', opacity: 0.45 },
              }}
            >
              {s}
            </ToggleButton>
          );
        })}
      </ToggleButtonGroup>
      {selected && left <= LOW_STOCK && (
        <Typography variant="caption" color="warning.light" sx={{ mt: -0.5 }}>
          {left === 1 ? '¡Última unidad' : `¡Últimas ${left} unidades`} en talla {selected}!
        </Typography>
      )}
      <Button
        variant="contained"
        size={size}
        startIcon={<AddShoppingCartIcon />}
        onClick={handleAdd}
        disabled={soldOut}
        fullWidth
      >
        {soldOut ? 'Agotada' : 'Añadir a la cesta'}
      </Button>
      {/* En <body>: el transform del hover de ProductCard haría que el position: fixed del aviso
          se colocase respecto a la tarjeta en vez de respecto a la ventana. */}
      <Portal>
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
              <Button color="inherit" size="small" href="/checkout" sx={{ whiteSpace: 'nowrap' }}>
                Ver cesta
              </Button>
            }
          >
            {product.name} · talla {selected} añadida
          </Alert>
        </Snackbar>
      </Portal>
    </Stack>
  );
}
