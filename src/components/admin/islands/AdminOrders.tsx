import { useMemo, useState } from 'react';
import Box from '@mui/material/Box';
import InputAdornment from '@mui/material/InputAdornment';
import Link from '@mui/material/Link';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Tabs from '@mui/material/Tabs';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import SearchIcon from '@mui/icons-material/Search';
import { formatDateTime, formatPrice } from '../../../lib/format';
import { ORDER_STATUSES, type OrderListItem, type OrderStatus } from '../../../lib/order';
import { normalize } from '../../../lib/search';
import AdminShell from '../AdminShell';
import OrderStatusChip from '../OrderStatusChip';

export type OrdersTab = OrderStatus | 'all';

/** Pestañas y su valor en la URL (?estado=…), para que el enlace y el botón Atrás las conserven. */
export const TAB_PARAM: Record<OrdersTab, string> = {
  pending: 'pendientes',
  completed: 'completados',
  cancelled: 'cancelados',
  all: 'todos',
};
const TAB_LABEL: Record<OrdersTab, string> = {
  pending: 'Pendientes',
  completed: 'Completados',
  cancelled: 'Cancelados',
  all: 'Todos',
};
const TABS: OrdersTab[] = [...ORDER_STATUSES, 'all'];

const fmtDate = (iso: string) => formatDateTime(iso, 'short');
const detailHref = (code: string) => `/cvltist/pedidos/${code}`;
const units = (n: number) => `${n} ${n === 1 ? 'camiseta' : 'camisetas'}`;

function OrdersTable({ orders }: { orders: OrderListItem[] }) {
  return (
    <TableContainer component={Paper} sx={{ display: { xs: 'none', md: 'block' } }}>
      <Table aria-label="Pedidos">
        <TableHead>
          <TableRow>
            <TableCell>Pedido</TableCell>
            <TableCell>Fecha</TableCell>
            <TableCell>Cliente</TableCell>
            <TableCell align="right">Uds.</TableCell>
            <TableCell align="right">Total</TableCell>
            <TableCell>Estado</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {orders.map((o) => (
            <TableRow
              key={o.code}
              hover
              onClick={(e) => {
                // Toda la fila lleva al detalle; el código es además un enlace real (teclado, abrir en pestaña).
                if (!(e.target as HTMLElement).closest('a')) window.location.assign(detailHref(o.code));
              }}
              sx={{ cursor: 'pointer' }}
            >
              <TableCell sx={{ fontFamily: 'monospace', whiteSpace: 'nowrap' }}>
                <Link href={detailHref(o.code)} color="inherit">
                  {o.code}
                </Link>
              </TableCell>
              <TableCell sx={{ whiteSpace: 'nowrap' }}>{fmtDate(o.createdAt)}</TableCell>
              <TableCell>
                <Box>{o.customerName}</Box>
                <Typography variant="caption" color="text.secondary">
                  {o.email}
                </Typography>
              </TableCell>
              <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>
                {o.units}
              </TableCell>
              <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums', fontWeight: 600, whiteSpace: 'nowrap' }}>
                {formatPrice(o.totalCents)}
              </TableCell>
              <TableCell>
                <OrderStatusChip status={o.status} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

function OrderCards({ orders }: { orders: OrderListItem[] }) {
  return (
    <Stack spacing={1.5} sx={{ display: { md: 'none' } }}>
      {orders.map((o) => (
        <Paper
          key={o.code}
          component="a"
          href={detailHref(o.code)}
          sx={{ p: 2, display: 'block', color: 'inherit', textDecoration: 'none', '&:hover': { borderColor: 'primary.main' } }}
        >
          <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', gap: 1 }}>
            <Typography sx={{ fontFamily: 'monospace', fontWeight: 700 }}>{o.code}</Typography>
            <OrderStatusChip status={o.status} />
          </Stack>
          <Typography sx={{ mt: 1 }}>{o.customerName}</Typography>
          <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'baseline', gap: 1 }}>
            <Typography variant="caption" color="text.secondary">
              {fmtDate(o.createdAt)} · {units(o.units)}
            </Typography>
            <Typography sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>{formatPrice(o.totalCents)}</Typography>
          </Stack>
        </Paper>
      ))}
    </Stack>
  );
}

interface Props {
  orders: OrderListItem[];
  initialTab: OrdersTab;
}

function Orders({ orders, initialTab }: Props) {
  const [tab, setTab] = useState<OrdersTab>(initialTab);
  const [query, setQuery] = useState('');

  const counts = useMemo(() => {
    const c: Record<OrdersTab, number> = { pending: 0, completed: 0, cancelled: 0, all: orders.length };
    for (const o of orders) c[o.status] += 1;
    return c;
  }, [orders]);

  const visible = useMemo(() => {
    const q = normalize(query.trim());
    const list = orders.filter(
      (o) =>
        (tab === 'all' || o.status === tab) &&
        (!q || normalize(`${o.code} ${o.customerName} ${o.email}`).includes(q)),
    );
    // Pendientes: el más antiguo primero, que es el siguiente en salir.
    return tab === 'pending' ? list.reverse() : list;
  }, [orders, tab, query]);

  const changeTab = (next: OrdersTab) => {
    setTab(next);
    const url = new URL(window.location.href);
    url.searchParams.set('estado', TAB_PARAM[next]);
    window.history.replaceState(null, '', url);
  };

  return (
    <Stack spacing={2.5}>
      <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Tabs value={tab} onChange={(_, v: OrdersTab) => changeTab(v)} variant="scrollable" allowScrollButtonsMobile aria-label="Estado de los pedidos">
          {TABS.map((t) => (
            <Tab key={t} value={t} label={`${TAB_LABEL[t]} (${counts[t]})`} />
          ))}
        </Tabs>
      </Box>

      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ alignItems: { sm: 'center' }, justifyContent: 'space-between' }}>
        <TextField
          size="small"
          placeholder="Buscar por código, nombre o email"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          sx={{ width: { xs: '100%', sm: 340 } }}
          slotProps={{
            htmlInput: { 'aria-label': 'Buscar pedidos' },
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" />
                </InputAdornment>
              ),
            },
          }}
        />
        {tab === 'pending' && visible.length > 1 && (
          <Typography variant="caption" color="text.secondary">
            Los más antiguos primero: son los siguientes en salir.
          </Typography>
        )}
      </Stack>

      {visible.length === 0 ? (
        <Paper sx={{ p: 4, textAlign: 'center' }}>
          <Typography color="text.secondary">
            {query
              ? 'Ningún pedido coincide con la búsqueda.'
              : tab === 'pending'
                ? 'No hay pedidos pendientes de enviar.'
                : tab === 'all'
                  ? 'Aún no hay pedidos. Aparecerán aquí cuando alguien pague desde la tienda.'
                  : `No hay pedidos ${TAB_LABEL[tab].toLowerCase()}.`}
          </Typography>
        </Paper>
      ) : (
        <>
          <OrdersTable orders={visible} />
          <OrderCards orders={visible} />
        </>
      )}
    </Stack>
  );
}

export default function AdminOrders(props: Props) {
  return (
    <AdminShell current="orders" title="Pedidos">
      <Orders {...props} />
    </AdminShell>
  );
}
