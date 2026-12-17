import type { ReactNode } from 'react';
import Box from '@mui/material/Box';
import Checkbox from '@mui/material/Checkbox';
import Collapse from '@mui/material/Collapse';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormHelperText from '@mui/material/FormHelperText';
import Grid from '@mui/material/Grid';
import Paper from '@mui/material/Paper';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { ORDER_FIELD_LIMITS as LIMIT, PROVINCES, provinceFromPostalCode } from '../../lib/order';

export interface CustomerValues {
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  phoneConsent: boolean;
  street: string;
  extra: string;
  city: string;
  province: string;
  postalCode: string;
  billingDifferent: boolean;
  billingName: string;
  billingTaxId: string;
  billingStreet: string;
  billingExtra: string;
  billingCity: string;
  billingProvince: string;
  billingPostalCode: string;
}

export const EMPTY_CUSTOMER: CustomerValues = {
  email: '',
  firstName: '',
  lastName: '',
  phone: '',
  phoneConsent: false,
  street: '',
  extra: '',
  city: '',
  province: '',
  postalCode: '',
  billingDifferent: false,
  billingName: '',
  billingTaxId: '',
  billingStreet: '',
  billingExtra: '',
  billingCity: '',
  billingProvince: '',
  billingPostalCode: '',
};

export type CustomerErrors = Partial<Record<keyof CustomerValues, string>>;
type TextKey = { [K in keyof CustomerValues]: CustomerValues[K] extends string ? K : never }[keyof CustomerValues];

interface Props {
  values: CustomerValues;
  errors: CustomerErrors;
  disabled: boolean;
  onChange: (patch: Partial<CustomerValues>) => void;
}

function Section({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <Paper component="fieldset" sx={{ p: { xs: 2, sm: 3 }, m: 0, minWidth: 0 }}>
      <Typography component="legend" variant="h6" sx={{ float: 'left', width: '100%', p: 0 }}>
        {title}
      </Typography>
      {subtitle && (
        <Typography variant="body2" color="text.secondary" sx={{ clear: 'both', pt: 0.5 }}>
          {subtitle}
        </Typography>
      )}
      <Box sx={{ clear: 'both', pt: 2.5 }}>{children}</Box>
    </Paper>
  );
}

/** Datos del cliente: contacto, dirección de envío y, si quiere, otra de facturación. */
export default function CustomerForm({ values, errors, disabled, onChange }: Props) {
  const field = (
    name: TextKey,
    label: string,
    opts: { autoComplete?: string; type?: string; maxLength?: number; inputMode?: 'email' | 'tel' | 'numeric'; required?: boolean; helper?: string } = {},
  ) => (
    <TextField
      name={name}
      label={label}
      value={values[name]}
      onChange={(e) => onChange({ [name]: e.target.value })}
      error={Boolean(errors[name])}
      helperText={errors[name] ?? opts.helper}
      required={opts.required ?? true}
      type={opts.type ?? 'text'}
      autoComplete={opts.autoComplete}
      disabled={disabled}
      fullWidth
      slotProps={{ htmlInput: { maxLength: opts.maxLength, inputMode: opts.inputMode } }}
    />
  );

  // Con un CP válido se rellena la provincia (sus dos primeras cifras son el código de provincia).
  const postal = (name: 'postalCode' | 'billingPostalCode', provinceKey: 'province' | 'billingProvince', section: string) => (
    <TextField
      name={name}
      label="Código postal"
      value={values[name]}
      onChange={(e) => {
        const value = e.target.value.replace(/\D/g, '').slice(0, 5);
        const province = provinceFromPostalCode(value);
        onChange(province ? { [name]: value, [provinceKey]: province } : { [name]: value });
      }}
      error={Boolean(errors[name])}
      helperText={errors[name]}
      required
      autoComplete={`${section} postal-code`}
      disabled={disabled}
      fullWidth
      slotProps={{ htmlInput: { inputMode: 'numeric', maxLength: 5 } }}
    />
  );

  const province = (name: 'province' | 'billingProvince', section: string) => (
    <TextField
      select
      name={name}
      label="Provincia"
      value={values[name]}
      onChange={(e) => onChange({ [name]: e.target.value })}
      error={Boolean(errors[name])}
      helperText={errors[name]}
      required
      autoComplete={`${section} address-level1`}
      disabled={disabled}
      fullWidth
      // Select nativo: funciona con el autorrelleno del navegador y con el teclado del móvil.
      slotProps={{ select: { native: true }, inputLabel: { shrink: true } }}
    >
      <option value="">Elige…</option>
      {PROVINCES.map((p) => (
        <option key={p} value={p}>
          {p}
        </option>
      ))}
    </TextField>
  );

  return (
    <>
      <Section title="Contacto" subtitle="Te enviaremos el recibo y el código del pedido a este email.">
        <Grid container spacing={2}>
          <Grid size={12}>{field('email', 'Email', { type: 'email', autoComplete: 'email', inputMode: 'email', maxLength: LIMIT.email })}</Grid>
          <Grid size={{ xs: 12, sm: 5 }}>{field('firstName', 'Nombre', { autoComplete: 'given-name', maxLength: LIMIT.firstName })}</Grid>
          <Grid size={{ xs: 12, sm: 7 }}>{field('lastName', 'Apellidos', { autoComplete: 'family-name', maxLength: LIMIT.lastName })}</Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            {field('phone', 'Teléfono', {
              type: 'tel',
              autoComplete: 'tel',
              inputMode: 'tel',
              maxLength: 20,
              helper: 'Para avisarte de la entrega.',
            })}
          </Grid>
          <Grid size={12}>
            <FormControlLabel
              sx={{ alignItems: 'flex-start', mr: 0 }}
              control={
                <Checkbox
                  name="phoneConsent"
                  checked={values.phoneConsent}
                  onChange={(e) => onChange({ phoneConsent: e.target.checked })}
                  disabled={disabled}
                  sx={{ mt: -0.75 }}
                  slotProps={{ input: { 'aria-invalid': Boolean(errors.phoneConsent), 'aria-describedby': 'phone-consent-help' } }}
                />
              }
              label={
                <Typography variant="body2">
                  Acepto que CVLT comparta mi teléfono con la empresa de transporte, solo para que pueda
                  contactarme si necesita darme información sobre la entrega de este paquete.
                </Typography>
              }
            />
            <FormHelperText id="phone-consent-help" error={Boolean(errors.phoneConsent)} sx={{ ml: 4 }}>
              {errors.phoneConsent ?? 'Sin este permiso el transportista no puede llamarte si hay algún problema.'}
            </FormHelperText>
          </Grid>
        </Grid>
      </Section>

      <Section title="Dirección de envío" subtitle="Solo enviamos a España.">
        <Grid container spacing={2}>
          <Grid size={12}>{field('street', 'Calle y número', { autoComplete: 'shipping address-line1', maxLength: LIMIT.street })}</Grid>
          <Grid size={12}>
            {field('extra', 'Piso, puerta, otros', {
              autoComplete: 'shipping address-line2',
              maxLength: LIMIT.extra,
              required: false,
              helper: 'Opcional: escalera, piso, puerta, urbanización…',
            })}
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>{postal('postalCode', 'province', 'shipping')}</Grid>
          <Grid size={{ xs: 12, sm: 8 }}>{field('city', 'Ciudad', { autoComplete: 'shipping address-level2', maxLength: LIMIT.city })}</Grid>
          <Grid size={12}>{province('province', 'shipping')}</Grid>
        </Grid>
      </Section>

      <Section title="Facturación">
        <FormControlLabel
          control={
            <Checkbox
              name="billingDifferent"
              checked={values.billingDifferent}
              onChange={(e) => onChange({ billingDifferent: e.target.checked })}
              disabled={disabled}
            />
          }
          label="Quiero la factura con otros datos o dirección"
        />
        <Typography variant="body2" color="text.secondary" sx={{ ml: 4 }}>
          {values.billingDifferent ? 'Opcional: solo si la factura va a otro nombre o dirección.' : 'Usaremos tu nombre y la dirección de envío.'}
        </Typography>
        <Collapse in={values.billingDifferent} unmountOnExit>
          <Grid container spacing={2} sx={{ pt: 2.5 }}>
            <Grid size={{ xs: 12, sm: 8 }}>{field('billingName', 'Nombre o razón social', { autoComplete: 'billing name', maxLength: LIMIT.billingName })}</Grid>
            <Grid size={{ xs: 12, sm: 4 }}>{field('billingTaxId', 'NIF/CIF', { maxLength: LIMIT.taxId, required: false, helper: 'Opcional' })}</Grid>
            <Grid size={12}>{field('billingStreet', 'Calle y número', { autoComplete: 'billing address-line1', maxLength: LIMIT.street })}</Grid>
            <Grid size={12}>
              {field('billingExtra', 'Piso, puerta, otros', { autoComplete: 'billing address-line2', maxLength: LIMIT.extra, required: false })}
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>{postal('billingPostalCode', 'billingProvince', 'billing')}</Grid>
            <Grid size={{ xs: 12, sm: 8 }}>{field('billingCity', 'Ciudad', { autoComplete: 'billing address-level2', maxLength: LIMIT.city })}</Grid>
            <Grid size={12}>{province('billingProvince', 'billing')}</Grid>
          </Grid>
        </Collapse>
      </Section>
    </>
  );
}
