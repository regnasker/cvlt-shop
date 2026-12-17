import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Autocomplete from '@mui/material/Autocomplete';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import Divider from '@mui/material/Divider';
import FormControlLabel from '@mui/material/FormControlLabel';
import Grid from '@mui/material/Grid';
import IconButton from '@mui/material/IconButton';
import LinearProgress from '@mui/material/LinearProgress';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import type { Product, Size } from '../../data/products';
import { formatPrice } from '../../lib/format';
import { startCheckout } from '../../lib/payments';
import {
  FREE_SHIPPING_FROM_CENTS,
  MAX_QUANTITY,
  addToCart,
  changeSize,
  computeTotals,
  removeLines,
  setQuantity,
  type ResolvedCartLine,
} from '../../stores/cart';
import AppProviders from '../AppProviders';
import ShirtArt from '../ShirtArt';
import { useCart } from '../useCart';

const defaultSize = (p: Product): Size => (p.sizes.includes('M') ? 'M' : p.sizes[0]);

function CartLineRow({
  line,
  selected,
  onToggle,
}: {
  line: ResolvedCartLine;
  selected: boolean;
  onToggle: () => void;
}) {
  const { product, key, size, quantity } = line;
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: 'auto 64px 1fr', sm: 'auto 88px 1fr auto' },
        gap: 2,
        alignItems: 'center',
        py: 2,
        opacity: selected ? 1 : 0.55,
        transition: 'opacity .2s',
      }}
    >
      <Checkbox
        checked={selected}
        onChange={onToggle}
        slotProps={{ input: { 'aria-label': `Incluir ${product.name} en el pago` } }}
      />
      <Box sx={{ bgcolor: '#0b0a0c', border: 1, borderColor: 'divider' }}>
        <ShirtArt product={product} decorative />
      </Box>
      <Stack spacing={1} sx={{ minWidth: 0 }}>
        <Box>
          <Typography variant="subtitle1" sx={{ fontWeight: 700, lineHeight: 1.2 }}>
            {product.name}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {product.film} · {product.year} · {formatPrice(product.priceCents)}/ud.
          </Typography>
        </Box>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 1 }}>
          <Select
            size="small"
            value={size}
            onChange={(e) => changeSize(key, e.target.value as Size)}
            inputProps={{ 'aria-label': `Talla de ${product.name}` }}
            sx={{ minWidth: 76 }}
          >
            {product.sizes.map((s) => (
              <MenuItem key={s} value={s}>
                {s}
              </MenuItem>
            ))}
          </Select>
          <Stack
            direction="row"
            sx={{ alignItems: 'center', border: 1, borderColor: 'divider', borderRadius: 1 }}
          >
            <IconButton
              size="small"
              onClick={() => setQuantity(key, quantity - 1)}
              disabled={quantity <= 1}
              aria-label="Quitar una unidad"
            >
              <RemoveIcon fontSize="small" />
            </IconButton>
            <Typography sx={{ minWidth: 28, textAlign: 'center', fontWeight: 700 }} aria-live="polite">
              {quantity}
            </Typography>
            <IconButton
              size="small"
              onClick={() => setQuantity(key, quantity + 1)}
              disabled={quantity >= MAX_QUANTITY}
              aria-label="Añadir una unidad"
            >
              <AddIcon fontSize="small" />
            </IconButton>
          </Stack>
          <IconButton onClick={() => removeLines([key])} aria-label={`Eliminar ${product.name}`}>
            <DeleteOutlineIcon />
          </IconButton>
          <Typography sx={{ display: { sm: 'none' }, ml: 'auto', fontWeight: 700 }}>
            {formatPrice(line.lineTotalCents)}
          </Typography>
        </Stack>
      </Stack>
      <Typography sx={{ display: { xs: 'none', sm: 'block' }, fontWeight: 700 }}>
        {formatPrice(line.lineTotalCents)}
      </Typography>
    </Box>
  );
}

function QuickAdd({ catalog }: { catalog: Product[] }) {
  const [picked, setPicked] = useState<Product[]>([]);
  const add = () => {
    picked.forEach((p) => addToCart(p.id, defaultSize(p)));
    setPicked([]);
  };
  return (
    <Paper sx={{ p: { xs: 2, sm: 3 } }}>
      <Typography variant="h6" component="h2" gutterBottom>
        Añadir más camisetas
      </Typography>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ alignItems: { sm: 'flex-start' } }}>
        <Autocomplete
          multiple
          fullWidth
          disableCloseOnSelect
          options={catalog}
          value={picked}
          onChange={(_, value) => setPicked(value)}
          getOptionLabel={(p) => `${p.name} — ${p.film}`}
          isOptionEqualToValue={(a, b) => a.id === b.id}
          renderInput={(params) => (
            <TextField
              {...params}
              label="Busca por película o diseño"
              helperText="Se añaden en talla M (o la primera disponible); podrás cambiarla en la lista."
            />
          )}
        />
        <Button
          variant="outlined"
          onClick={add}
          disabled={picked.length === 0}
          sx={{ whiteSpace: 'nowrap', minHeight: 56 }}
        >
          Añadir {picked.length > 0 ? `(${picked.length})` : ''}
        </Button>
      </Stack>
    </Paper>
  );
}

function CheckoutView({ catalog }: { catalog: Product[] }) {
  const { lines, ready } = useCart();
  // Guardamos las DESmarcadas para que lo que se añada entre ya seleccionado.
  const [deselected, setDeselected] = useState<ReadonlySet<string>>(new Set());
  const [paying, setPaying] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const selectedLines = lines.filter((l) => !deselected.has(l.key));
  const totals = computeTotals(selectedLines);
  const allSelected = lines.length > 0 && selectedLines.length === lines.length;

  const toggle = (key: string) =>
    setDeselected((prev) => {
      const next = new Set(prev);
      if (!next.delete(key)) next.add(key);
      return next;
    });
  const toggleAll = () =>
    setDeselected(allSelected ? new Set(lines.map((l) => l.key)) : new Set());

  const pay = async () => {
    setPaying(true);
    setNotice(null);
    try {
      const result = await startCheckout(
        selectedLines.map(({ productId, size, quantity }) => ({ productId, size, quantity })),
      );
      if (result.status === 'redirect') {
        window.location.assign(result.url);
        return;
      }
      setNotice(result.message);
    } finally {
      setPaying(false);
    }
  };

  if (!ready) return <LinearProgress aria-label="Cargando cesta" />;

  return (
    <Grid container spacing={4} sx={{ alignItems: 'flex-start' }}>
      <Grid size={{ xs: 12, md: 8 }}>
        <Stack spacing={3}>
          {lines.length === 0 ? (
            <Paper sx={{ p: 4, textAlign: 'center' }}>
              <Typography variant="h5" component="h2" gutterBottom>
                La cripta está vacía
              </Typography>
              <Typography color="text.secondary" sx={{ mb: 3 }}>
                Aún no has elegido ninguna camiseta.
              </Typography>
              <Button variant="contained" href="/camisetas">
                Ver camisetas
              </Button>
            </Paper>
          ) : (
            <Paper sx={{ px: { xs: 1.5, sm: 3 }, py: 1 }}>
              <Stack
                direction="row"
                sx={{ alignItems: 'center', justifyContent: 'space-between', py: 1 }}
              >
                <FormControlLabel
                  label={`Seleccionar todo (${lines.length})`}
                  control={
                    <Checkbox
                      checked={allSelected}
                      indeterminate={selectedLines.length > 0 && !allSelected}
                      onChange={toggleAll}
                    />
                  }
                />
                <Button
                  color="inherit"
                  size="small"
                  startIcon={<DeleteOutlineIcon />}
                  disabled={selectedLines.length === 0}
                  onClick={() => removeLines(selectedLines.map((l) => l.key))}
                >
                  Eliminar seleccionadas
                </Button>
              </Stack>
              {lines.map((line) => (
                <Box key={line.key}>
                  <Divider />
                  <CartLineRow
                    line={line}
                    selected={!deselected.has(line.key)}
                    onToggle={() => toggle(line.key)}
                  />
                </Box>
              ))}
            </Paper>
          )}
          <QuickAdd catalog={catalog} />
        </Stack>
      </Grid>

      <Grid size={{ xs: 12, md: 4 }} sx={{ position: { md: 'sticky' }, top: { md: 88 } }}>
        <Paper sx={{ p: 3 }} component="section" aria-labelledby="summary-title">
          <Typography id="summary-title" variant="h5" component="h2" gutterBottom>
            Resumen
          </Typography>
          <Stack spacing={1.5}>
            <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
              <Typography color="text.secondary">
                Subtotal ({totals.itemCount} {totals.itemCount === 1 ? 'camiseta' : 'camisetas'})
              </Typography>
              <Typography>{formatPrice(totals.subtotalCents)}</Typography>
            </Stack>
            <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
              <Typography color="text.secondary">Envío</Typography>
              <Typography>
                {totals.itemCount > 0 && totals.shippingCents === 0
                  ? 'Gratis'
                  : formatPrice(totals.shippingCents)}
              </Typography>
            </Stack>
            {totals.itemCount > 0 && totals.shippingCents > 0 && (
              <Typography variant="caption" color="text.secondary">
                Te faltan {formatPrice(FREE_SHIPPING_FROM_CENTS - totals.subtotalCents)} para el envío
                gratis.
              </Typography>
            )}
            <Divider />
            <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
              <Typography variant="h6" component="p">
                Total
              </Typography>
              <Typography variant="h5" component="p">
                {formatPrice(totals.totalCents)}
              </Typography>
            </Stack>
            <Button
              variant="contained"
              size="large"
              startIcon={<LockOutlinedIcon />}
              disabled={totals.itemCount === 0 || paying}
              onClick={pay}
            >
              {paying ? 'Procesando…' : `Pagar ${formatPrice(totals.totalCents)}`}
            </Button>
            {notice && (
              <Alert severity="info" onClose={() => setNotice(null)}>
                {notice}
              </Alert>
            )}
            <Typography variant="caption" color="text.secondary" sx={{ textAlign: 'center' }}>
              Pago seguro con Stripe · próximamente
            </Typography>
          </Stack>
        </Paper>
      </Grid>
    </Grid>
  );
}

export default function Checkout({ catalog }: { catalog: Product[] }) {
  return (
    <AppProviders>
      <CheckoutView catalog={catalog} />
    </AppProviders>
  );
}
