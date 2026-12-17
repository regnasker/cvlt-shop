import { useEffect, useState, type ReactNode, type SubmitEvent } from 'react';
import { actions, isInputError } from 'astro:actions';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Collapse from '@mui/material/Collapse';
import Divider from '@mui/material/Divider';
import FormControlLabel from '@mui/material/FormControlLabel';
import Grid from '@mui/material/Grid';
import InputAdornment from '@mui/material/InputAdornment';
import Paper from '@mui/material/Paper';
import Snackbar from '@mui/material/Snackbar';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import { formatPrice } from '../../../lib/format';
import {
  SHIPPING_LIMITS,
  deliveryLabel,
  missingForFreeShipping,
  shippingCents,
  type ShippingSettings,
} from '../../../lib/shipping';
import AdminShell from '../AdminShell';

const FORM_ID = 'shipping-form';

interface Values {
  cost: string;
  freeShippingEnabled: boolean;
  freeFrom: string;
  minDays: string;
  maxDays: string;
}

const euros = (cents: number) => (cents / 100).toFixed(2);
const toCents = (s: string) => {
  const n = Number(s.trim().replace(',', '.'));
  return s.trim() === '' || Number.isNaN(n) ? Number.NaN : Math.round(n * 100);
};
const toInt = (s: string) => (s.trim() === '' ? Number.NaN : Number(s));

function fromSettings(s: ShippingSettings): Values {
  return {
    cost: euros(s.costCents),
    freeShippingEnabled: s.freeShippingEnabled,
    freeFrom: euros(s.freeFromCents),
    minDays: String(s.minDays),
    maxDays: String(s.maxDays),
  };
}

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

// En móvil la tabla no cabe con cuatro columnas: el subtotal se deduce del total y el envío.
const hideOnPhone = { display: { xs: 'none', sm: 'table-cell' } };

/** Pedidos de ejemplo (1, 2 y 3 camisetas a precio típico) con los portes en edición. */
function Preview({ settings, typicalPriceCents }: { settings: ShippingSettings; typicalPriceCents: number }) {
  const examples = [1, 2, 3].map((units) => {
    const subtotal = typicalPriceCents * units;
    const ship = shippingCents(subtotal, units, settings);
    return { units, subtotal, ship, total: subtotal + ship, missing: missingForFreeShipping(subtotal, settings) };
  });
  const firstMissing = examples.find((e) => e.missing !== null);
  return (
    <Paper sx={{ p: { xs: 2, sm: 3 } }}>
      <Typography variant="h6" component="h2">
        Así lo verá el cliente
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, mb: 2 }}>
        Pedidos de ejemplo con camisetas de {formatPrice(typicalPriceCents)} (precio típico del catálogo).
      </Typography>
      <Table size="small" aria-label="Ejemplos de pedido">
        <TableHead>
          <TableRow>
            <TableCell>Pedido</TableCell>
            <TableCell align="right" sx={hideOnPhone}>
              Subtotal
            </TableCell>
            <TableCell align="right">Envío</TableCell>
            <TableCell align="right">Total</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {examples.map((e) => (
            <TableRow key={e.units}>
              <TableCell sx={{ whiteSpace: 'nowrap' }}>
                {e.units} {e.units === 1 ? 'camiseta' : 'camisetas'}
              </TableCell>
              <TableCell align="right" sx={{ ...hideOnPhone, fontVariantNumeric: 'tabular-nums' }}>
                {formatPrice(e.subtotal)}
              </TableCell>
              <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums', fontWeight: e.ship === 0 ? 700 : 400 }}>
                {e.ship === 0 ? 'Gratis' : formatPrice(e.ship)}
              </TableCell>
              <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums', fontWeight: 600 }}>
                {formatPrice(e.total)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <Divider sx={{ my: 2 }} />
      <Typography variant="caption" color="text.secondary" component="p" sx={{ mb: 1 }}>
        En la pasarela de pago, bajo el envío:
      </Typography>
      <Stack spacing={0.75}>
        {firstMissing && (
          <Typography variant="body2" color="text.secondary">
            «Te faltan {formatPrice(firstMissing.missing!)} para el envío gratis.»
          </Typography>
        )}
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', color: 'text.secondary' }}>
          <LocalShippingOutlinedIcon fontSize="small" />
          <Typography variant="body2">{deliveryLabel(settings)}</Typography>
        </Stack>
      </Stack>
    </Paper>
  );
}

interface Props {
  settings: ShippingSettings;
  typicalPriceCents: number;
}

function ShippingForm({ settings: initial, typicalPriceCents }: Props) {
  const [values, setValues] = useState(() => fromSettings(initial));
  const [errors, setErrors] = useState<Partial<Record<string, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!dirty) return;
    const handler = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);

  const set = <K extends keyof Values>(key: K, value: Values[K], errorKey: string = key) => {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((e) => ({ ...e, [errorKey]: undefined }));
    setDirty(true);
  };

  const freeFromCents = toCents(values.freeFrom);
  const draft: ShippingSettings = {
    costCents: toCents(values.cost),
    freeShippingEnabled: values.freeShippingEnabled,
    // Con el envío gratis desactivado el campo está oculto: si quedó vacío, se conserva el último umbral.
    freeFromCents: values.freeShippingEnabled || Number.isFinite(freeFromCents) ? freeFromCents : initial.freeFromCents,
    minDays: toInt(values.minDays),
    maxDays: toInt(values.maxDays),
  };
  // La vista previa solo se pinta con números válidos; si no, muestra lo último guardado.
  const previewable = Object.values(draft).every((v) => typeof v === 'boolean' || Number.isFinite(v));

  const submit = async (event: SubmitEvent) => {
    event.preventDefault();
    setSaving(true);
    setFormError(null);
    const { error } = await actions.admin.saveShipping(draft);
    setSaving(false);
    if (error) {
      if (isInputError(error)) {
        setErrors(Object.fromEntries(Object.entries(error.fields).map(([k, v]) => [k, v?.[0]])));
        setFormError('Revisa los campos marcados.');
      } else {
        setFormError(error.message);
      }
      return;
    }
    setDirty(false);
    setSaved(true);
  };

  const money = (endAdornment = '€') => ({
    htmlInput: { min: 0, step: 0.01, inputMode: 'decimal' as const },
    input: { endAdornment: <InputAdornment position="end">{endAdornment}</InputAdornment> },
  });

  return (
    <Box component="form" id={FORM_ID} onSubmit={submit} noValidate>
      {formError && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {formError}
        </Alert>
      )}
      <Grid container spacing={3} sx={{ alignItems: 'flex-start' }}>
        <Grid size={{ xs: 12, md: 7 }}>
          <Stack spacing={3}>
            <Section
              title="Tarifa de envío"
              subtitle="Una tarifa única por pedido, igual para todas las camisetas y sin importar cuántas lleve."
            >
              <TextField
                label="Coste del envío"
                type="number"
                value={values.cost}
                onChange={(e) => set('cost', e.target.value, 'costCents')}
                error={Boolean(errors.costCents)}
                helperText={errors.costCents ?? 'Pon 0 para que el envío sea siempre gratis.'}
                sx={{ maxWidth: 240 }}
                fullWidth
                slotProps={money()}
              />
            </Section>

            <Section title="Envío gratis" subtitle="Se calcula sobre el subtotal con descuentos, sin contar el envío.">
              <FormControlLabel
                control={
                  <Switch
                    checked={values.freeShippingEnabled}
                    onChange={(e) => set('freeShippingEnabled', e.target.checked, 'freeFromCents')}
                  />
                }
                label="Ofrecer envío gratis a partir de un importe"
              />
              <Collapse in={values.freeShippingEnabled}>
                <TextField
                  label="Envío gratis desde"
                  type="number"
                  value={values.freeFrom}
                  onChange={(e) => set('freeFrom', e.target.value, 'freeFromCents')}
                  error={Boolean(errors.freeFromCents)}
                  helperText={errors.freeFromCents ?? 'Pedidos de este importe o más no pagan envío.'}
                  disabled={!values.freeShippingEnabled}
                  sx={{ maxWidth: 240, mt: 2 }}
                  fullWidth
                  slotProps={money()}
                />
              </Collapse>
            </Section>

            <Section title="Plazo de entrega" subtitle="Se muestra en la pasarela de pago. En días laborables.">
              <Stack direction="row" spacing={2}>
                <TextField
                  label="Mínimo"
                  type="number"
                  value={values.minDays}
                  onChange={(e) => set('minDays', e.target.value)}
                  error={Boolean(errors.minDays)}
                  helperText={errors.minDays}
                  sx={{ maxWidth: 160 }}
                  fullWidth
                  slotProps={{
                    htmlInput: { min: 1, max: SHIPPING_LIMITS.maxDays, step: 1 },
                    input: { endAdornment: <InputAdornment position="end">días</InputAdornment> },
                  }}
                />
                <TextField
                  label="Máximo"
                  type="number"
                  value={values.maxDays}
                  onChange={(e) => set('maxDays', e.target.value)}
                  error={Boolean(errors.maxDays)}
                  helperText={errors.maxDays}
                  sx={{ maxWidth: 160 }}
                  fullWidth
                  slotProps={{
                    htmlInput: { min: 1, max: SHIPPING_LIMITS.maxDays, step: 1 },
                    input: { endAdornment: <InputAdornment position="end">días</InputAdornment> },
                  }}
                />
              </Stack>
            </Section>
          </Stack>
        </Grid>

        <Grid size={{ xs: 12, md: 5 }} sx={{ position: { md: 'sticky' }, top: { md: 88 } }}>
          <Stack spacing={2}>
            <Preview settings={previewable ? draft : initial} typicalPriceCents={typicalPriceCents} />
            <Button type="submit" variant="contained" size="large" disabled={saving || !dirty}>
              {saving ? 'Guardando…' : dirty ? 'Guardar cambios' : 'Sin cambios'}
            </Button>
            <Typography variant="caption" color="text.secondary">
              Se aplica al momento a todos los pedidos nuevos. Los pedidos ya hechos conservan los portes que pagaron.
            </Typography>
          </Stack>
        </Grid>
      </Grid>

      <Snackbar
        open={saved}
        autoHideDuration={3000}
        onClose={() => setSaved(false)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert severity="success" variant="filled" onClose={() => setSaved(false)}>
          Portes de envío guardados.
        </Alert>
      </Snackbar>
    </Box>
  );
}

export default function AdminShipping(props: Props) {
  return (
    <AdminShell
      current="shipping"
      title="Envío"
      actions={
        <Button type="submit" form={FORM_ID} variant="contained" sx={{ flexShrink: 0 }}>
          Guardar
        </Button>
      }
    >
      <ShippingForm {...props} />
    </AdminShell>
  );
}
