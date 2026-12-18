import { useState, type ReactNode } from 'react';
import { actions } from 'astro:actions';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import Divider from '@mui/material/Divider';
import Grid from '@mui/material/Grid';
import Link from '@mui/material/Link';
import Paper from '@mui/material/Paper';
import Snackbar from '@mui/material/Snackbar';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import CancelOutlinedIcon from '@mui/icons-material/CancelOutlined';
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined';
import ForwardToInboxIcon from '@mui/icons-material/ForwardToInbox';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import TaskAltIcon from '@mui/icons-material/TaskAlt';
import UndoIcon from '@mui/icons-material/Undo';
import { formatDateTime, formatPrice } from '../../../lib/format';
import { ORDER_TRANSITIONS, addressLines, customerName, formatPhone, type Order, type OrderStatus } from '../../../lib/order';
import { deliveryLabel } from '../../../lib/shipping';
import AdminShell from '../AdminShell';
import OrderStatusChip from '../OrderStatusChip';

type Notice = { severity: 'success' | 'error'; message: string };

const fmt = (iso: string) => formatDateTime(iso, 'short');

function Section({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <Paper component="section" sx={{ p: { xs: 2, sm: 3 } }}>
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 1.5, gap: 1 }}>
        <Typography variant="h6" component="h2">
          {title}
        </Typography>
        {action}
      </Stack>
      {children}
    </Paper>
  );
}

const Lines = ({ lines }: { lines: string[] }) => (
  <Box>
    {lines.map((l, i) => (
      <Typography key={i} sx={{ lineHeight: 1.6, overflowWrap: 'anywhere' }}>
        {l}
      </Typography>
    ))}
  </Box>
);

interface Props {
  order: Order;
  /** Ids de productos que siguen existiendo (para enlazar al editor). */
  liveProductIds: string[];
  /** Ruta del recibo público del cliente. */
  receiptPath: string;
}

function OrderDetail({ order: initial, liveProductIds, receiptPath }: Props) {
  const [order, setOrder] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const live = new Set(liveProductIds);
  const allowed = ORDER_TRANSITIONS[order.status];
  const units = order.items.reduce((n, i) => n + i.quantity, 0);

  const changeStatus = async (status: OrderStatus, message: string) => {
    setBusy(true);
    const { data, error } = await actions.admin.setOrderStatus({ code: order.code, status });
    setBusy(false);
    setConfirmCancel(false);
    if (error) return setNotice({ severity: 'error', message: error.message });
    setOrder(data);
    setNotice({ severity: 'success', message });
  };

  const resend = async () => {
    setBusy(true);
    const { data, error } = await actions.admin.resendOrderEmail({ code: order.code });
    setBusy(false);
    if (error) {
      setOrder((o) => ({ ...o, emailError: error.message }));
      return setNotice({ severity: 'error', message: error.message });
    }
    setOrder((o) => ({ ...o, emailSentAt: data.sentAt, emailError: null }));
    setNotice({ severity: 'success', message: `Correo reenviado a ${order.email}.` });
  };

  return (
    <Stack spacing={3}>
      <Link href="/cvltist/pedidos" color="text.secondary" underline="hover" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, alignSelf: 'flex-start' }}>
        <ArrowBackIcon fontSize="small" /> Pedidos
      </Link>

      <Paper sx={{ p: { xs: 2, sm: 3 } }}>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={2}
          sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' } }}
        >
          <Box>
            <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 1 }}>
              <Typography sx={{ fontFamily: 'monospace', fontSize: 22, fontWeight: 700 }}>{order.code}</Typography>
              <OrderStatusChip status={order.status} />
            </Stack>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              {fmt(order.createdAt)} · {units} {units === 1 ? 'camiseta' : 'camisetas'} · {formatPrice(order.totalCents)}
            </Typography>
          </Box>
          <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', rowGap: 1 }}>
            {allowed.includes('completed') && (
              <Button
                variant="contained"
                startIcon={<TaskAltIcon />}
                disabled={busy}
                onClick={() => changeStatus('completed', 'Pedido marcado como completado.')}
              >
                Marcar como completado
              </Button>
            )}
            {allowed.includes('pending') && (
              <Button
                color="inherit"
                startIcon={<UndoIcon />}
                disabled={busy}
                onClick={() => changeStatus('pending', 'El pedido vuelve a estar pendiente.')}
              >
                Volver a pendiente
              </Button>
            )}
            {allowed.includes('cancelled') && (
              <Button color="inherit" variant="outlined" startIcon={<CancelOutlinedIcon />} disabled={busy} onClick={() => setConfirmCancel(true)}>
                Cancelar pedido
              </Button>
            )}
          </Stack>
        </Stack>
        {order.status === 'cancelled' && (
          <Alert severity="info" variant="outlined" sx={{ mt: 2 }}>
            Cancelado el {fmt(order.cancelledAt!)}. Sus unidades volvieron al stock.
          </Alert>
        )}
      </Paper>

      <Grid container spacing={3} sx={{ alignItems: 'flex-start' }}>
        <Grid size={{ xs: 12, md: 7 }}>
          <Stack spacing={3}>
            <Section title="Artículos">
              <Table size="small" aria-label="Artículos del pedido" sx={{ '& td, & th': { px: { xs: 0.75, sm: 2 } } }}>
                <TableHead>
                  <TableRow>
                    <TableCell>Camiseta</TableCell>
                    <TableCell>Talla</TableCell>
                    <TableCell align="right">Uds.</TableCell>
                    <TableCell align="right" sx={{ display: { xs: 'none', sm: 'table-cell' } }}>
                      Precio
                    </TableCell>
                    <TableCell align="right">Total</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {order.items.map((i, n) => (
                    <TableRow key={n}>
                      <TableCell>
                        {i.productId && live.has(i.productId) ? (
                          <Link href={`/cvltist/productos/${i.productId}`} color="inherit">
                            {i.productName}
                          </Link>
                        ) : (
                          i.productName
                        )}
                        {i.productFilm && (
                          <Typography variant="caption" color="text.secondary" component="div">
                            {i.productFilm}
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell>{i.size}</TableCell>
                      <TableCell align="right">{i.quantity}</TableCell>
                      <TableCell align="right" sx={{ display: { xs: 'none', sm: 'table-cell' }, whiteSpace: 'nowrap' }}>
                        {formatPrice(i.unitPriceCents)}
                      </TableCell>
                      <TableCell align="right" sx={{ whiteSpace: 'nowrap', fontWeight: 600 }}>
                        {formatPrice(i.unitPriceCents * i.quantity)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <Stack spacing={0.75} sx={{ mt: 2, maxWidth: 320, ml: 'auto' }}>
                {[
                  ['Subtotal', formatPrice(order.subtotalCents)],
                  ['Envío', order.shippingCents === 0 ? 'Gratis' : formatPrice(order.shippingCents)],
                ].map(([label, value]) => (
                  <Stack key={label} direction="row" sx={{ justifyContent: 'space-between' }}>
                    <Typography color="text.secondary">{label}</Typography>
                    <Typography>{value}</Typography>
                  </Stack>
                ))}
                <Divider />
                <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
                  <Typography sx={{ fontWeight: 700 }}>Total</Typography>
                  <Typography sx={{ fontWeight: 700 }}>{formatPrice(order.totalCents)}</Typography>
                </Stack>
              </Stack>
            </Section>

            <Section title="Historial">
              <Stack spacing={0.75}>
                <Typography>Pedido realizado · {fmt(order.createdAt)}</Typography>
                {order.completedAt && <Typography>Completado · {fmt(order.completedAt)}</Typography>}
                {order.cancelledAt && <Typography>Cancelado · {fmt(order.cancelledAt)}</Typography>}
                <Typography variant="body2" color="text.secondary">
                  Pago: {order.paymentMethod === 'simulated' ? 'simulado (Stripe aún no está conectado; no se cobró nada)' : order.paymentMethod}
                </Typography>
              </Stack>
            </Section>
          </Stack>
        </Grid>

        <Grid size={{ xs: 12, md: 5 }}>
          <Stack spacing={3}>
            <Section title="Cliente">
              <Typography sx={{ fontWeight: 700 }}>{customerName(order)}</Typography>
              <Link href={`mailto:${order.email}`} sx={{ display: 'block', overflowWrap: 'anywhere' }}>
                {order.email}
              </Link>
              <Link href={`tel:${order.phone}`} sx={{ display: 'block' }}>
                {formatPhone(order.phone)}
              </Link>
              <Typography variant="caption" color="text.secondary" component="p" sx={{ mt: 1 }}>
                Permitió compartir su teléfono con el transportista ({fmt(order.phoneConsentAt)}).
              </Typography>
            </Section>

            <Section title="Envío">
              <Lines lines={[customerName(order), ...addressLines(order.shippingAddress)]} />
              <Typography variant="caption" color="text.secondary" component="p" sx={{ mt: 1 }}>
                Prometido al comprar: {deliveryLabel({ minDays: order.deliveryMinDays, maxDays: order.deliveryMaxDays }).toLowerCase()}.
              </Typography>
            </Section>

            <Section title="Facturación">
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
            </Section>

            <Section title="Correo de confirmación">
              {order.emailError ? (
                <Alert severity="error" variant="outlined">
                  No se pudo enviar: {order.emailError}
                </Alert>
              ) : order.emailSentAt ? (
                <Typography>Enviado a {order.email} · {fmt(order.emailSentAt)}</Typography>
              ) : (
                <Typography color="text.secondary">Aún no consta como enviado.</Typography>
              )}
              <Stack direction="row" spacing={1} sx={{ mt: 2, flexWrap: 'wrap', rowGap: 1 }}>
                <Button size="small" color="inherit" variant="outlined" startIcon={<OpenInNewIcon />} href={`/cvltist/pedidos/${order.code}/correo`} target="_blank">
                  Ver correo
                </Button>
                <Button size="small" color="inherit" variant="outlined" startIcon={<ForwardToInboxIcon />} disabled={busy} onClick={resend}>
                  Reenviar
                </Button>
                <Button size="small" color="inherit" startIcon={<OpenInNewIcon />} href={receiptPath} target="_blank" rel="noreferrer">
                  Recibo del cliente
                </Button>
                <Button size="small" color="inherit" startIcon={<FileDownloadOutlinedIcon />} href={`${receiptPath}/recibo.pdf`} download={`${order.code}.pdf`}>
                  PDF
                </Button>
              </Stack>
            </Section>
          </Stack>
        </Grid>
      </Grid>

      <Dialog open={confirmCancel} onClose={() => !busy && setConfirmCancel(false)}>
        <DialogTitle>¿Cancelar el pedido {order.code}?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            {units === 1 ? 'La camiseta vuelve' : `Las ${units} camisetas vuelven`} al stock y el pedido deja de contar como venta. No se puede deshacer.
            {order.paymentMethod === 'simulated' && ' El pago fue simulado, así que no hay dinero que devolver.'}
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button color="inherit" onClick={() => setConfirmCancel(false)} disabled={busy}>
            No, mantenerlo
          </Button>
          <Button color="error" variant="contained" disabled={busy} onClick={() => changeStatus('cancelled', 'Pedido cancelado; las unidades vuelven al stock.')}>
            Cancelar pedido
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar open={!!notice} autoHideDuration={4000} onClose={() => setNotice(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
        <Alert severity={notice?.severity ?? 'success'} variant="filled" onClose={() => setNotice(null)}>
          {notice?.message}
        </Alert>
      </Snackbar>
    </Stack>
  );
}

export default function AdminOrderDetail(props: Props) {
  return (
    <AdminShell current="orders" title={`Pedido ${props.order.code}`}>
      <OrderDetail {...props} />
    </AdminShell>
  );
}
