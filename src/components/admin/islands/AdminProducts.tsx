import { useEffect, useMemo, useState } from 'react';
import { actions } from 'astro:actions';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import Paper from '@mui/material/Paper';
import Snackbar from '@mui/material/Snackbar';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import SearchIcon from '@mui/icons-material/Search';
import StarIcon from '@mui/icons-material/Star';
import StarBorderIcon from '@mui/icons-material/StarBorder';
import { filmLabel, totalStock, type Product } from '../../../lib/product';
import { searchProducts } from '../../../lib/search';
import Price from '../../Price';
import ProductImage from '../../ProductImage';
import AdminShell from '../AdminShell';
import StockChips from '../StockChips';

type Notice = { severity: 'success' | 'error'; message: string };

function FeaturedToggle({ product, onFeature }: { product: Product; onFeature: (p: Product) => void }) {
  const label = product.isFeatured ? 'Es la última novedad' : 'Marcar como última novedad';
  return (
    <Tooltip title={label}>
      <IconButton
        onClick={() => !product.isFeatured && onFeature(product)}
        aria-label={`${label}: ${product.name}`}
        aria-pressed={product.isFeatured}
        sx={{ color: product.isFeatured ? 'warning.main' : 'text.secondary' }}
      >
        {product.isFeatured ? <StarIcon /> : <StarBorderIcon />}
      </IconButton>
    </Tooltip>
  );
}

function RowActions({ product, onDelete }: { product: Product; onDelete: (p: Product) => void }) {
  return (
    <Stack direction="row" sx={{ justifyContent: 'flex-end' }}>
      <Tooltip title="Editar">
        <IconButton href={`/cvltist/productos/${product.id}`} aria-label={`Editar ${product.name}`}>
          <EditOutlinedIcon />
        </IconButton>
      </Tooltip>
      <Tooltip title="Eliminar">
        <IconButton onClick={() => onDelete(product)} aria-label={`Eliminar ${product.name}`}>
          <DeleteOutlinedIcon />
        </IconButton>
      </Tooltip>
    </Stack>
  );
}

function Thumb({ product }: { product: Product }) {
  return (
    <Box sx={{ width: 56, flexShrink: 0, bgcolor: '#0b0a0c', border: 1, borderColor: 'divider' }}>
      <ProductImage product={product} decorative />
    </Box>
  );
}

function NameCell({ product }: { product: Product }) {
  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography sx={{ fontWeight: 700 }} noWrap>
        {product.name}
      </Typography>
      <Typography variant="caption" color="text.secondary" noWrap component="p">
        {filmLabel(product) || 'Sin película asociada'}
      </Typography>
    </Box>
  );
}

interface Props {
  products: Product[];
  /** Nombre del producto recién guardado o eliminado (viene del editor). */
  flash: Notice | null;
}

function ProductsView({ products: initial, flash }: Props) {
  const [products, setProducts] = useState(initial);
  const [query, setQuery] = useState('');
  const [toDelete, setToDelete] = useState<Product | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(flash);

  // El aviso viene en la URL (?saved=…); se limpia para que no reaparezca al recargar.
  useEffect(() => {
    if (flash) window.history.replaceState(null, '', window.location.pathname);
  }, [flash]);

  const visible = useMemo(() => (query.trim() ? searchProducts(query, products) : products), [query, products]);
  const soldOut = products.filter((p) => totalStock(p) === 0).length;
  const featured = products.find((p) => p.isFeatured);

  const feature = async (product: Product) => {
    const { error } = await actions.admin.setFeatured({ id: product.id });
    if (error) return setNotice({ severity: 'error', message: error.message });
    setProducts((ps) => ps.map((p) => ({ ...p, isFeatured: p.id === product.id })));
    setNotice({ severity: 'success', message: `«${product.name}» es ahora la última novedad.` });
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    setBusy(true);
    const { error } = await actions.admin.deleteProduct({ id: toDelete.id });
    setBusy(false);
    if (error) return setNotice({ severity: 'error', message: error.message });
    setProducts((ps) => ps.filter((p) => p.id !== toDelete.id));
    setNotice({ severity: 'success', message: `«${toDelete.name}» eliminada.` });
    setToDelete(null);
  };

  return (
    <Stack spacing={2.5}>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ alignItems: { sm: 'center' } }}>
        <TextField
          size="small"
          placeholder="Buscar por nombre o película"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          sx={{ flex: 1, maxWidth: { sm: 360 } }}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" />
                </InputAdornment>
              ),
            },
            htmlInput: { 'aria-label': 'Buscar productos' },
          }}
        />
        <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', rowGap: 1 }}>
          <Chip size="small" label={`${products.length} camisetas`} />
          {soldOut > 0 && <Chip size="small" variant="outlined" label={`${soldOut} agotadas`} />}
          {featured ? (
            <Chip
              size="small"
              variant="outlined"
              icon={<StarIcon />}
              label={`Novedad: ${featured.name}`}
              sx={{ '& .MuiChip-icon': { color: 'warning.main' }, maxWidth: 280 }}
            />
          ) : (
            products.length > 0 && (
              <Tooltip title="Mientras no elijas una, la portada muestra el lanzamiento más reciente.">
                <Chip
                  size="small"
                  variant="outlined"
                  icon={<StarBorderIcon />}
                  label={`Sin novedad elegida · portada: ${products[0].name}`}
                  sx={{ maxWidth: 320 }}
                />
              </Tooltip>
            )
          )}
        </Stack>
      </Stack>

      {visible.length === 0 ? (
        <Paper sx={{ p: 4, textAlign: 'center' }}>
          <Typography color="text.secondary" sx={{ mb: 2 }}>
            {products.length === 0 ? 'Todavía no hay camisetas.' : `Nada coincide con «${query}».`}
          </Typography>
          <Button variant="contained" startIcon={<AddIcon />} href="/cvltist/productos/nuevo">
            Nueva camiseta
          </Button>
        </Paper>
      ) : (
        <>
          {/* Escritorio: tabla */}
          <TableContainer component={Paper} sx={{ display: { xs: 'none', md: 'block' } }}>
            <Table aria-label="Camisetas">
              <TableHead>
                <TableRow>
                  <TableCell>Camiseta</TableCell>
                  <TableCell>Precio</TableCell>
                  <TableCell>Tallas · unidades</TableCell>
                  <TableCell align="right">Stock</TableCell>
                  <TableCell align="center">Novedad</TableCell>
                  <TableCell align="right">
                    <span className="sr-only">Acciones</span>
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {visible.map((p) => (
                  <TableRow key={p.id} hover>
                    <TableCell sx={{ maxWidth: 320 }}>
                      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                        <Thumb product={p} />
                        <NameCell product={p} />
                      </Stack>
                    </TableCell>
                    <TableCell sx={{ minWidth: 150 }}>
                      <Price product={p} variant="body1" />
                    </TableCell>
                    <TableCell>
                      <StockChips stock={p.stock} />
                    </TableCell>
                    <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>
                      {totalStock(p) === 0 ? (
                        <Typography variant="body2" color="warning.light" sx={{ fontWeight: 700 }}>
                          Agotada
                        </Typography>
                      ) : (
                        totalStock(p)
                      )}
                    </TableCell>
                    <TableCell align="center">
                      <FeaturedToggle product={p} onFeature={feature} />
                    </TableCell>
                    <TableCell align="right">
                      <RowActions product={p} onDelete={setToDelete} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>

          {/* Móvil: tarjetas */}
          <Stack spacing={1.5} sx={{ display: { md: 'none' } }}>
            {visible.map((p) => (
              <Paper key={p.id} sx={{ p: 2 }}>
                <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                  <Thumb product={p} />
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <NameCell product={p} />
                  </Box>
                  <FeaturedToggle product={p} onFeature={feature} />
                </Stack>
                <Stack spacing={1} sx={{ mt: 1.5 }}>
                  <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                    <Price product={p} variant="body1" />
                    <Typography variant="body2" color={totalStock(p) ? 'text.secondary' : 'warning.light'}>
                      {totalStock(p) ? `${totalStock(p)} uds.` : 'Agotada'}
                    </Typography>
                  </Stack>
                  <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', gap: 1 }}>
                    <StockChips stock={p.stock} />
                    <RowActions product={p} onDelete={setToDelete} />
                  </Stack>
                </Stack>
              </Paper>
            ))}
          </Stack>
        </>
      )}

      <Dialog open={toDelete !== null} onClose={() => !busy && setToDelete(null)}>
        <DialogTitle>¿Eliminar «{toDelete?.name}»?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Desaparecerá de la tienda y se borrará su imagen. Los pedidos ya hechos conservan el nombre y el
            precio. No se puede deshacer.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button color="inherit" onClick={() => setToDelete(null)} disabled={busy}>
            Cancelar
          </Button>
          <Button color="error" variant="contained" onClick={confirmDelete} disabled={busy}>
            {busy ? 'Eliminando…' : 'Eliminar'}
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={notice !== null}
        autoHideDuration={4000}
        onClose={() => setNotice(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert severity={notice?.severity ?? 'success'} variant="filled" onClose={() => setNotice(null)}>
          {notice?.message}
        </Alert>
      </Snackbar>
    </Stack>
  );
}

export default function AdminProducts(props: Props) {
  return (
    <AdminShell
      current="products"
      title="Productos"
      actions={
        <Button variant="contained" startIcon={<AddIcon />} href="/cvltist/productos/nuevo" sx={{ flexShrink: 0 }}>
          <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
            Nueva camiseta
          </Box>
          <Box component="span" sx={{ display: { sm: 'none' } }}>
            Nueva
          </Box>
        </Button>
      }
    >
      <ProductsView {...props} />
    </AdminShell>
  );
}
