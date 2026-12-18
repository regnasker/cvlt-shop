import type { ReactNode } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import Grid from '@mui/material/Grid';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutlined';
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import MailOutlineIcon from '@mui/icons-material/MailOutlined';
import { formatDateTime, formatPrice } from '../../lib/format';
import { addressLines, customerName, formatPhone, type Order } from '../../lib/order';
import type { Product } from '../../lib/product';
import { deliveryLabel } from '../../lib/shipping';
import AppProviders from '../AppProviders';
import ProductImage from '../ProductImage';

const STATUS_TEXT: Record<Order['status'], string> = {
  pending: 'En preparación',
  completed: 'Completado',
  cancelled: 'Cancelado',
};


function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Box>
      <Typography variant="overline" color="text.secondary" component="h3" sx={{ letterSpacing: 2, lineHeight: 2 }}>
        {title}
      </Typography>
      {children}
    </Box>
  );
}

const Lines = ({ lines }: { lines: string[] }) => (
  <>
    {lines.map((l, i) => (
      <Typography key={i} sx={{ lineHeight: 1.6, overflowWrap: 'anywhere' }}>
        {l}
      </Typography>
    ))}
  </>
);

interface Props {
  order: Order;
  /** Productos del pedido que siguen en el catálogo (para la imagen). */
  products: Product[];
  /** Enlace al recibo en PDF (mismo token que esta página). */
  pdfHref: string;
}

function Receipt({ order, products, pdfHref }: Props) {
  const byId = new Map(products.map((p) => [p.id, p]));
  return (
    <Stack spacing={3} sx={{ maxWidth: 880, mx: 'auto' }}>
      <Paper sx={{ p: { xs: 3, sm: 4 }, textAlign: 'center' }}>
        <CheckCircleOutlineIcon sx={{ fontSize: 48, color: 'success.light' }} aria-hidden />
        <Typography variant="h4" component="h1" sx={{ mt: 1 }}>
          ¡Gracias, {order.firstName}!
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 1 }}>
          Pedido realizado el {formatDateTime(order.createdAt)} · {STATUS_TEXT[order.status]}
        </Typography>
        <Box
          sx={{ display: 'inline-block', mt: 3, px: 3, py: 1.5, border: '1px dashed', borderColor: 'primary.main' }}
        >
          <Typography variant="caption" color="text.secondary" sx={{ letterSpacing: 2, textTransform: 'uppercase' }}>
            Código de pedido
          </Typography>
          <Typography sx={{ fontFamily: 'monospace', fontSize: { xs: 24, sm: 28 }, fontWeight: 700, letterSpacing: 3 }}>
            {order.code}
          </Typography>
        </Box>
        <Stack direction="row" spacing={1} sx={{ justifyContent: 'center', alignItems: 'center', mt: 2, color: 'text.secondary' }}>
          <MailOutlineIcon fontSize="small" aria-hidden />
          <Typography variant="body2" sx={{ overflowWrap: 'anywhere' }}>
            Te hemos enviado el recibo y el código a <strong>{order.email}</strong>.
          </Typography>
        </Stack>
        <Button
          variant="outlined"
          color="inherit"
          href={pdfHref}
          download={`${order.code}.pdf`}
          startIcon={<FileDownloadOutlinedIcon />}
          sx={{ mt: 3 }}
        >
          Descargar PDF
        </Button>
      </Paper>

      {order.status === 'cancelled' && <Alert severity="warning">Este pedido se ha cancelado.</Alert>}
      {order.paymentMethod === 'simulated' && (
        <Alert severity="info" variant="outlined">
          <strong>Pago de prueba.</strong> El cobro con Stripe aún no está activo, así que no se te ha cargado nada.
        </Alert>
      )}

      <Paper sx={{ p: { xs: 2, sm: 3 } }} component="section" aria-labelledby="items-title">
        <Typography id="items-title" variant="h6" component="h2" gutterBottom>
          Desglose
        </Typography>
        <Stack divider={<Divider />} component="ul" sx={{ listStyle: 'none', p: 0, m: 0 }}>
          {order.items.map((i, n) => {
            const product = i.productId ? byId.get(i.productId) : undefined;
            return (
              <Stack key={n} component="li" direction="row" spacing={2} sx={{ alignItems: 'center', py: 1.5 }}>
                <Box sx={{ width: { xs: 56, sm: 72 }, flexShrink: 0, bgcolor: '#0b0a0c', border: 1, borderColor: 'divider' }}>
                  {product && <ProductImage product={product} decorative />}
                </Box>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography sx={{ fontWeight: 700 }}>{i.productName}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    {[i.productFilm, `Talla ${i.size}`, `${i.quantity} × ${formatPrice(i.unitPriceCents)}`].filter(Boolean).join(' · ')}
                  </Typography>
                </Box>
                <Typography sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>{formatPrice(i.unitPriceCents * i.quantity)}</Typography>
              </Stack>
            );
          })}
        </Stack>
        <Divider />
        <Stack spacing={1} sx={{ mt: 2, maxWidth: 320, ml: 'auto' }}>
          <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
            <Typography color="text.secondary">Subtotal</Typography>
            <Typography>{formatPrice(order.subtotalCents)}</Typography>
          </Stack>
          <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
            <Typography color="text.secondary">Envío</Typography>
            <Typography>{order.shippingCents === 0 ? 'Gratis' : formatPrice(order.shippingCents)}</Typography>
          </Stack>
          <Divider />
          <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
            <Typography variant="h6" component="p">
              Total
            </Typography>
            <Typography variant="h5" component="p">
              {formatPrice(order.totalCents)}
            </Typography>
          </Stack>
        </Stack>
      </Paper>

      <Paper sx={{ p: { xs: 2, sm: 3 } }}>
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, sm: 6 }}>
            <Block title="Envío">
              <Lines lines={[customerName(order), ...addressLines(order.shippingAddress), `Tel. ${formatPhone(order.phone)}`]} />
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mt: 1.5, color: 'text.secondary' }}>
                <LocalShippingOutlinedIcon fontSize="small" aria-hidden />
                <Typography variant="body2">
                  {deliveryLabel({ minDays: order.deliveryMinDays, maxDays: order.deliveryMaxDays })}
                </Typography>
              </Stack>
            </Block>
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <Block title="Facturación">
              {order.billing ? (
                <Lines
                  lines={[
                    order.billing.name,
                    ...(order.billing.taxId ? [`NIF/CIF: ${order.billing.taxId}`] : []),
                    ...addressLines(order.billing),
                  ]}
                />
              ) : (
                <Typography color="text.secondary">La misma que la de envío.</Typography>
              )}
            </Block>
          </Grid>
        </Grid>
      </Paper>

      <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center' }}>
        Guarda esta página o el correo: el enlace es privado y solo lo tienes tú.
      </Typography>
      <Button variant="contained" href="/camisetas" sx={{ alignSelf: 'center' }}>
        Seguir comprando
      </Button>
    </Stack>
  );
}

export default function OrderReceipt(props: Props) {
  return (
    <AppProviders>
      <Receipt {...props} />
    </AppProviders>
  );
}
