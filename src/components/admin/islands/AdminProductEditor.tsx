import { useEffect, useRef, useState, type ChangeEvent, type DragEvent, type SubmitEvent, type ReactNode } from 'react';
import { actions, isInputError } from 'astro:actions';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormHelperText from '@mui/material/FormHelperText';
import Grid from '@mui/material/Grid';
import InputAdornment from '@mui/material/InputAdornment';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import BlockIcon from '@mui/icons-material/Block';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CloudUploadOutlinedIcon from '@mui/icons-material/CloudUploadOutlined';
import { formatPrice } from '../../../lib/format';
import {
  MAX_DISCOUNT_PERCENT,
  SIZES,
  filmLabel,
  finalPriceCents,
  totalStock,
  type Product,
  type ProductArt,
  type Size,
} from '../../../lib/product';
import Price from '../../Price';
import ProductImage from '../../ProductImage';
import AdminShell from '../AdminShell';

const FORM_ID = 'product-form';
const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
const MAX_BYTES = 5 * 1024 * 1024;
const PLACEHOLDER_ART: ProductArt = { shirt: '#111014', ink: '#e8e2d6', accent: '#c1121f', motif: 'moon' };

type Errors = Partial<Record<string, string>>;

interface Values {
  name: string;
  description: string;
  tagline: string;
  film: string;
  year: string;
  director: string;
  price: string;
  discountPercent: string;
  stock: Record<Size, string>;
  releasedAt: string;
  isFeatured: boolean;
}

function initialValues(p: Product | null, today: string): Values {
  return {
    name: p?.name ?? '',
    description: p?.description ?? '',
    tagline: p?.tagline ?? '',
    film: p?.film ?? '',
    year: p?.year ? String(p.year) : '',
    director: p?.director ?? '',
    price: p ? (p.priceCents / 100).toFixed(2) : '',
    discountPercent: String(p?.discountPercent ?? 0),
    stock: Object.fromEntries(SIZES.map((s) => [s, String(p?.stock[s] ?? 0)])) as Record<Size, string>,
    releasedAt: p?.releasedAt ?? today,
    isFeatured: p?.isFeatured ?? false,
  };
}

const toInt = (s: string) => (s.trim() === '' || Number.isNaN(Number(s)) ? 0 : Math.max(0, Math.trunc(Number(s))));

function Section({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <Paper component="section" sx={{ p: { xs: 2, sm: 3 } }}>
      <Typography variant="h6" component="h2">
        {title}
      </Typography>
      {subtitle && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          {subtitle}
        </Typography>
      )}
      <Box sx={{ mt: 2.5 }}>{children}</Box>
    </Paper>
  );
}

interface Props {
  product: Product | null;
  /** Nombre de la novedad actual si es otra camiseta (para avisar de que se sustituye). */
  currentFeaturedName: string | null;
  today: string;
}

function Editor({ product, currentFeaturedName, today }: Props) {
  const [values, setValues] = useState(() => initialValues(product, today));
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [removeImage, setRemoveImage] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [dragging, setDragging] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  // Aviso al salir con cambios sin guardar.
  useEffect(() => {
    if (!dirty) return;
    const handler = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);

  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);

  const set = <K extends keyof Values>(key: K, value: Values[K]) => {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
    setDirty(true);
  };
  const setStock = (size: Size, value: string) => {
    setValues((v) => ({ ...v, stock: { ...v.stock, [size]: value } }));
    setErrors((e) => ({ ...e, [`stock_${size}`]: undefined }));
    setDirty(true);
  };
  const field = (key: keyof Values) => ({
    name: key,
    value: values[key] as string,
    onChange: (e: ChangeEvent<HTMLInputElement>) => set(key, e.target.value as never),
    error: Boolean(errors[key]),
    helperText: errors[key],
    fullWidth: true,
  });

  const pickFile = (f: File | undefined) => {
    if (!f) return;
    if (!ACCEPTED.includes(f.type)) return setErrors((e) => ({ ...e, image: 'Usa JPG, PNG, WebP o AVIF.' }));
    if (f.size > MAX_BYTES) return setErrors((e) => ({ ...e, image: 'La imagen supera los 5 MB.' }));
    setErrors((e) => ({ ...e, image: undefined }));
    setFile(f);
    setPreview(URL.createObjectURL(f));
    setRemoveImage(false);
    setDirty(true);
  };
  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    pickFile(e.dataTransfer.files[0]);
  };
  const clearImage = () => {
    setFile(null);
    setPreview(null);
    setRemoveImage(Boolean(product?.image));
    if (fileInput.current) fileInput.current.value = '';
    setDirty(true);
  };

  const stockNumbers = Object.fromEntries(SIZES.map((s) => [s, toInt(values.stock[s])])) as Record<Size, number>;
  const draft: Product = {
    id: product?.id ?? 'nueva',
    name: values.name || 'Nueva camiseta',
    film: values.film,
    year: values.year ? Number(values.year) : null,
    director: values.director,
    tagline: values.tagline,
    description: values.description,
    priceCents: Math.round((Number(values.price.replace(',', '.')) || 0) * 100),
    discountPercent: Math.min(MAX_DISCOUNT_PERCENT, toInt(values.discountPercent)),
    image: preview ?? (removeImage ? null : (product?.image ?? null)),
    stock: stockNumbers,
    releasedAt: values.releasedAt,
    isFeatured: values.isFeatured,
    art: product?.art ?? PLACEHOLDER_ART,
  };
  const hasImage = Boolean(draft.image);

  const submit = async (event: SubmitEvent) => {
    event.preventDefault();
    setSaving(true);
    setFormError(null);
    const fd = new FormData();
    if (product) fd.set('id', product.id);
    for (const key of ['name', 'description', 'tagline', 'film', 'year', 'director', 'discountPercent', 'releasedAt'] as const) {
      fd.set(key, values[key].trim());
    }
    fd.set('price', values.price.trim().replace(',', '.'));
    for (const s of SIZES) fd.set(`stock_${s}`, values.stock[s].trim());
    if (values.isFeatured) fd.set('isFeatured', 'on');
    if (file) fd.set('image', file);
    if (removeImage) fd.set('removeImage', 'on');

    const { data, error } = await actions.admin.saveProduct(fd);
    if (error) {
      setSaving(false);
      if (isInputError(error)) {
        setErrors(Object.fromEntries(Object.entries(error.fields).map(([k, v]) => [k, v?.[0]])));
        setFormError('Revisa los campos marcados.');
      } else {
        setFormError(error.message);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setDirty(false);
    window.location.assign(`/cvltist/productos?saved=${encodeURIComponent(data.name)}`);
  };

  const remove = async () => {
    if (!product) return;
    setSaving(true);
    const { error } = await actions.admin.deleteProduct({ id: product.id });
    if (error) {
      setSaving(false);
      setConfirmDelete(false);
      return setFormError(error.message);
    }
    setDirty(false);
    window.location.assign(`/cvltist/productos?deleted=${encodeURIComponent(product.name)}`);
  };

  const replacesFeatured = values.isFeatured && currentFeaturedName && !product?.isFeatured;

  return (
    <Box component="form" id={FORM_ID} onSubmit={submit} noValidate>
      {formError && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {formError}
        </Alert>
      )}
      <Grid container spacing={3} sx={{ alignItems: 'flex-start' }}>
        <Grid size={{ xs: 12, md: 8 }}>
          <Stack spacing={3}>
            <Section title="Información">
              <Stack spacing={2.5}>
                <TextField {...field('name')} label="Nombre" required autoFocus={!product} slotProps={{ htmlInput: { maxLength: 80 } }} />
                <TextField
                  {...field('description')}
                  label="Descripción"
                  multiline
                  minRows={4}
                  helperText={errors.description ?? `${values.description.length}/2000 · Tejido, estampado, corte…`}
                  slotProps={{ htmlInput: { maxLength: 2000 } }}
                />
                <TextField
                  {...field('tagline')}
                  label="Lema (opcional)"
                  helperText={errors.tagline ?? 'Frase corta que aparece en la tarjeta del catálogo.'}
                  slotProps={{ htmlInput: { maxLength: 160 } }}
                />
              </Stack>
            </Section>

            <Section title="Película" subtitle="Opcional. Se muestra sobre el nombre en la tienda.">
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField {...field('film')} label="Título" />
                </Grid>
                <Grid size={{ xs: 5, sm: 2 }}>
                  <TextField {...field('year')} label="Año" type="number" slotProps={{ htmlInput: { min: 1888, max: 2100 } }} />
                </Grid>
                <Grid size={{ xs: 7, sm: 4 }}>
                  <TextField {...field('director')} label="Dirección" />
                </Grid>
              </Grid>
            </Section>

            <Section title="Imagen" subtitle="JPG, PNG, WebP o AVIF de hasta 5 MB. Mejor cuadrada (1:1). Sin imagen se usa la ilustración generada.">
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2.5} sx={{ alignItems: { sm: 'center' } }}>
                <Box
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragging(true);
                  }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={onDrop}
                  sx={{
                    width: { xs: '100%', sm: 200 },
                    maxWidth: 280,
                    flexShrink: 0,
                    border: 2,
                    borderStyle: 'dashed',
                    borderColor: dragging ? 'primary.main' : errors.image ? 'error.main' : 'divider',
                    bgcolor: dragging ? 'rgba(193,18,31,0.08)' : '#0b0a0c',
                    transition: 'border-color .2s, background-color .2s',
                  }}
                >
                  <ProductImage product={draft} />
                </Box>
                <Stack spacing={1.5} sx={{ alignItems: 'flex-start' }}>
                  <input
                    ref={fileInput}
                    type="file"
                    accept={ACCEPTED.join(',')}
                    hidden
                    onChange={(e) => pickFile(e.target.files?.[0])}
                  />
                  <Button variant="outlined" startIcon={<CloudUploadOutlinedIcon />} onClick={() => fileInput.current?.click()}>
                    {hasImage ? 'Cambiar imagen' : 'Subir imagen'}
                  </Button>
                  {hasImage && (
                    <Button color="inherit" size="small" onClick={clearImage}>
                      Quitar imagen
                    </Button>
                  )}
                  <Typography variant="caption" color="text.secondary">
                    También puedes arrastrarla sobre el recuadro.
                  </Typography>
                  {file && (
                    <Typography variant="caption" color="text.secondary">
                      {file.name} ·{' '}
                      {file.size < 1024 * 1024
                        ? `${Math.max(1, Math.round(file.size / 1024))} KB`
                        : `${(file.size / 1024 / 1024).toFixed(1)} MB`}
                    </Typography>
                  )}
                  {errors.image && <FormHelperText error>{errors.image}</FormHelperText>}
                </Stack>
              </Stack>
            </Section>

            <Section
              title="Tallas y stock"
              subtitle="Unidades por talla. Con 0 unidades la talla aparece en la tienda como no disponible."
            >
              <Stack spacing={1.5}>
                {SIZES.map((size) => {
                  const qty = stockNumbers[size];
                  const available = qty > 0;
                  return (
                    <Stack key={size} direction="row" spacing={2} sx={{ alignItems: 'center' }}>
                      <Typography sx={{ width: 40, fontWeight: 700, fontSize: 18 }}>{size}</Typography>
                      <TextField
                        name={`stock_${size}`}
                        type="number"
                        size="small"
                        value={values.stock[size]}
                        onChange={(e) => setStock(size, e.target.value)}
                        error={Boolean(errors[`stock_${size}`])}
                        helperText={errors[`stock_${size}`]}
                        sx={{ width: 140 }}
                        slotProps={{
                          htmlInput: { min: 0, step: 1, 'aria-label': `Unidades en talla ${size}` },
                          input: { endAdornment: <InputAdornment position="end">uds.</InputAdornment> },
                        }}
                      />
                      <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', color: available ? 'text.primary' : 'text.secondary' }}>
                        {available ? (
                          <CheckCircleIcon fontSize="small" sx={{ color: '#0aac23' }} />
                        ) : (
                          <BlockIcon fontSize="small" />
                        )}
                        <Typography variant="body2">{available ? 'Disponible' : 'No disponible'}</Typography>
                      </Stack>
                    </Stack>
                  );
                })}
                <Typography variant="body2" color="text.secondary" sx={{ pt: 1 }}>
                  Stock total: <strong>{totalStock(draft)}</strong> uds.
                </Typography>
              </Stack>
            </Section>
          </Stack>
        </Grid>

        <Grid size={{ xs: 12, md: 4 }} sx={{ position: { md: 'sticky' }, top: { md: 88 } }}>
          <Stack spacing={3}>
            <Section title="Precio">
              <Stack spacing={2.5}>
                <TextField
                  {...field('price')}
                  label="Precio"
                  type="number"
                  required
                  slotProps={{
                    htmlInput: { min: 0, step: 0.01, inputMode: 'decimal' },
                    input: { endAdornment: <InputAdornment position="end">€</InputAdornment> },
                  }}
                />
                <TextField
                  {...field('discountPercent')}
                  label="Descuento"
                  type="number"
                  helperText={errors.discountPercent ?? `0 = sin descuento · máximo ${MAX_DISCOUNT_PERCENT} %`}
                  slotProps={{
                    htmlInput: { min: 0, max: MAX_DISCOUNT_PERCENT, step: 1 },
                    input: { endAdornment: <InputAdornment position="end">%</InputAdornment> },
                  }}
                />
                <Box>
                  <Typography variant="caption" color="text.secondary">
                    Precio en la tienda
                  </Typography>
                  <Price product={draft} />
                  {draft.discountPercent > 0 && (
                    <Typography variant="caption" color="text.secondary">
                      Ahorro de {formatPrice(draft.priceCents - finalPriceCents(draft))} por unidad
                    </Typography>
                  )}
                </Box>
              </Stack>
            </Section>

            <Section title="Publicación">
              <Stack spacing={2}>
                <TextField
                  {...field('releasedAt')}
                  label="Fecha de lanzamiento"
                  type="date"
                  required
                  helperText={errors.releasedAt ?? 'Ordena el catálogo: lo más reciente primero.'}
                  slotProps={{ inputLabel: { shrink: true } }}
                />
                <Box>
                  <FormControlLabel
                    control={
                      <Switch
                        name="isFeatured"
                        checked={values.isFeatured}
                        onChange={(e) => set('isFeatured', e.target.checked)}
                      />
                    }
                    label="Última novedad"
                  />
                  <FormHelperText sx={{ mt: 0 }}>
                    {replacesFeatured
                      ? `Sustituirá a «${currentFeaturedName}» en la portada.`
                      : values.isFeatured
                        ? 'Aparece destacada en la portada.'
                        : 'Destácala en la portada de la tienda.'}
                  </FormHelperText>
                </Box>
              </Stack>
            </Section>

            <Paper sx={{ p: 2 }}>
              <Typography variant="caption" color="text.secondary">
                Vista previa
              </Typography>
              <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', mt: 1 }}>
                <Box sx={{ width: 64, flexShrink: 0, bgcolor: '#0b0a0c', border: 1, borderColor: 'divider' }}>
                  <ProductImage product={draft} decorative />
                </Box>
                <Box sx={{ minWidth: 0 }}>
                  <Typography sx={{ fontWeight: 700 }} noWrap>
                    {draft.name}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" noWrap component="p">
                    {filmLabel(draft) || '—'}
                  </Typography>
                </Box>
              </Stack>
            </Paper>

            <Stack spacing={1}>
              <Button type="submit" variant="contained" size="large" disabled={saving}>
                {saving ? 'Guardando…' : product ? 'Guardar cambios' : 'Crear camiseta'}
              </Button>
              <Button color="inherit" href="/cvltist/productos" disabled={saving}>
                Cancelar
              </Button>
              {product && (
                <Button color="error" onClick={() => setConfirmDelete(true)} disabled={saving}>
                  Eliminar camiseta
                </Button>
              )}
            </Stack>
          </Stack>
        </Grid>
      </Grid>

      <Dialog open={confirmDelete} onClose={() => !saving && setConfirmDelete(false)}>
        <DialogTitle>¿Eliminar «{product?.name}»?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Desaparecerá de la tienda y se borrará su imagen. Los pedidos ya hechos conservan el nombre y el
            precio. No se puede deshacer.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button color="inherit" onClick={() => setConfirmDelete(false)} disabled={saving}>
            Cancelar
          </Button>
          <Button color="error" variant="contained" onClick={remove} disabled={saving}>
            Eliminar
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

export default function AdminProductEditor(props: Props) {
  return (
    <AdminShell
      current="products"
      title={props.product ? `Editar · ${props.product.name}` : 'Nueva camiseta'}
      actions={
        <Button type="submit" form={FORM_ID} variant="contained" sx={{ flexShrink: 0 }}>
          Guardar
        </Button>
      }
    >
      <Editor {...props} />
    </AdminShell>
  );
}
