import { useMemo, useState, type ReactNode } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Grid from '@mui/material/Grid';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ReplayIcon from '@mui/icons-material/Replay';
import { formatPrice } from '../../../lib/format';
import AdminShell from '../AdminShell';
import RevenueChart, { RevenueTable } from '../RevenueChart';
import { SHOP_TIME_ZONE, change, periodStats, type SaleRow } from '../salesStats';

const RANGES = [7, 30, 90] as const;
type Range = (typeof RANGES)[number];

// Colores de estado reservados: siempre con icono + texto, nunca solos.
const STATUS = {
  paid: { label: 'Pagado', color: '#0aac23', icon: <CheckCircleIcon fontSize="small" /> },
  refunded: { label: 'Reembolsado', color: '#f18a59', icon: <ReplayIcon fontSize="small" /> },
} as const;

const saleDate = new Intl.DateTimeFormat('es-ES', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: SHOP_TIME_ZONE,
});
const hideOnPhone = { display: { xs: 'none', sm: 'table-cell' } } as const;
const percent = new Intl.NumberFormat('es-ES', { style: 'percent', maximumFractionDigits: 0 });
const integer = new Intl.NumberFormat('es-ES');

/** Variación frente al periodo anterior. `upIsGood=false` para métricas como reembolsos. */
function Delta({ value, upIsGood = true, range }: { value: number | null; upIsGood?: boolean; range: Range }) {
  if (value === null) {
    return (
      <Typography variant="caption" color="text.secondary">
        Sin datos de los {range} días anteriores
      </Typography>
    );
  }
  const flat = Math.abs(value) < 0.005;
  const good = flat ? null : value > 0 === upIsGood;
  const Icon = value >= 0 ? ArrowUpwardIcon : ArrowDownwardIcon;
  return (
    <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
      {!flat && (
        <Icon sx={{ fontSize: 16, color: good ? 'success.light' : 'error.light' }} aria-hidden />
      )}
      <Typography
        variant="caption"
        sx={{ fontWeight: 700, color: good === null ? 'text.secondary' : good ? 'success.light' : 'error.light' }}
      >
        {value > 0 ? '+' : ''}
        {percent.format(value)}
      </Typography>
      <Typography variant="caption" color="text.secondary">
        vs. {range} días anteriores
      </Typography>
    </Stack>
  );
}

function StatTile({ label, value, delta }: { label: string; value: string; delta: ReactNode }) {
  return (
    <Paper sx={{ p: 2.5, height: '100%' }}>
      <Typography variant="body2" color="text.secondary" component="h3">
        {label}
      </Typography>
      <Typography sx={{ fontSize: 28, fontWeight: 600, lineHeight: 1.3, my: 0.5 }}>{value}</Typography>
      {delta}
    </Paper>
  );
}

interface Props {
  orders: SaleRow[];
  /** Instante de referencia del servidor (evita desajustes al hidratar). */
  now: string;
  isDemo: boolean;
}

function Dashboard({ orders, now, isDemo }: Props) {
  const [range, setRange] = useState<Range>(30);
  const [showTable, setShowTable] = useState(false);
  const stats = useMemo(() => periodStats(orders, range, now), [orders, range, now]);
  const { current: cur, previous: prev } = stats;
  const latest = stats.sales.slice(0, 10);

  return (
    <Stack spacing={3}>
      {isDemo && (
        <Alert severity="info" variant="outlined">
          <strong>Datos de ejemplo.</strong> Estos pedidos se generaron automáticamente en
          desarrollo. Las ventas reales aparecerán aquí cuando se conecte el pago con Stripe.
        </Alert>
      )}

      {/* El filtro de periodo manda sobre todo lo que hay debajo. */}
      <ToggleButtonGroup
        exclusive
        size="small"
        value={range}
        onChange={(_, v: Range | null) => v && setRange(v)}
        aria-label="Periodo"
        sx={{ alignSelf: 'flex-start' }}
      >
        {RANGES.map((r) => (
          <ToggleButton key={r} value={r} sx={{ px: 2 }}>
            Últimos {r} días
          </ToggleButton>
        ))}
      </ToggleButtonGroup>

      <Paper sx={{ p: { xs: 2.5, md: 3 } }}>
        <Typography variant="body2" color="text.secondary" component="h2">
          Balance neto · últimos {range} días
        </Typography>
        <Typography sx={{ fontSize: { xs: 48, md: 56 }, fontWeight: 600, lineHeight: 1.15, my: 0.5 }}>
          {formatPrice(cur.netCents)}
        </Typography>
        <Delta value={change(cur.netCents, prev.netCents)} range={range} />
        <Typography variant="caption" color="text.secondary" component="p" sx={{ mt: 1 }}>
          {formatPrice(cur.grossCents)} vendidos − {formatPrice(cur.refundedCents)} reembolsados
        </Typography>
      </Paper>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <StatTile
            label="Pedidos pagados"
            value={integer.format(cur.paidOrders)}
            delta={<Delta value={change(cur.paidOrders, prev.paidOrders)} range={range} />}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <StatTile
            label="Ticket medio"
            value={formatPrice(cur.avgTicketCents)}
            delta={<Delta value={change(cur.avgTicketCents, prev.avgTicketCents)} range={range} />}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <StatTile
            label="Camisetas vendidas"
            value={integer.format(cur.units)}
            delta={<Delta value={change(cur.units, prev.units)} range={range} />}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <StatTile
            label="Reembolsos"
            value={formatPrice(cur.refundedCents)}
            delta={
              <Delta value={change(cur.refundedCents, prev.refundedCents)} upIsGood={false} range={range} />
            }
          />
        </Grid>
      </Grid>

      <Paper sx={{ p: { xs: 2, md: 3 } }}>
        <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 2, gap: 2 }}>
          <Box>
            <Typography variant="h6" component="h2">
              Ingresos netos por día
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Pedidos pagados, sin reembolsos
            </Typography>
          </Box>
          <Button size="small" color="inherit" onClick={() => setShowTable((s) => !s)} aria-pressed={showTable}>
            {showTable ? 'Ver gráfico' : 'Ver tabla'}
          </Button>
        </Stack>
        {showTable ? <RevenueTable data={stats.daily} /> : <RevenueChart data={stats.daily} />}
      </Paper>

      <Paper sx={{ p: { xs: 2, md: 3 } }}>
        <Typography variant="h6" component="h2" gutterBottom>
          Últimas ventas
        </Typography>
        {latest.length === 0 ? (
          <Typography color="text.secondary">Sin ventas en este periodo.</Typography>
        ) : (
          <TableContainer>
            <Table size="small" aria-label="Últimas ventas" sx={{ '& td, & th': { px: { xs: 1, sm: 2 } } }}>
              <TableHead>
                <TableRow>
                  <TableCell sx={hideOnPhone}>Pedido</TableCell>
                  <TableCell sx={hideOnPhone}>Fecha</TableCell>
                  <TableCell>Cliente</TableCell>
                  <TableCell align="right" sx={hideOnPhone}>
                    Uds.
                  </TableCell>
                  <TableCell align="right">Total</TableCell>
                  <TableCell sx={hideOnPhone}>Estado</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {latest.map((o) => {
                  const status = STATUS[o.status];
                  const statusChip = (
                    <Chip
                      size="small"
                      variant="outlined"
                      icon={status.icon}
                      label={status.label}
                      sx={{ '& .MuiChip-icon': { color: status.color } }}
                    />
                  );
                  return (
                    <TableRow key={o.id} hover>
                      <TableCell sx={{ ...hideOnPhone, fontVariantNumeric: 'tabular-nums', color: 'text.secondary' }}>
                        #{o.id}
                      </TableCell>
                      <TableCell sx={{ ...hideOnPhone, whiteSpace: 'nowrap' }}>
                        {saleDate.format(new Date(o.createdAt))}
                      </TableCell>
                      <TableCell>
                        <Box sx={{ whiteSpace: { sm: 'nowrap' } }}>{o.customerName}</Box>
                        {/* En móvil la fecha y las unidades van bajo el cliente. */}
                        <Typography variant="caption" color="text.secondary" sx={{ display: { sm: 'none' } }}>
                          {saleDate.format(new Date(o.createdAt))} · {o.units} uds.
                        </Typography>
                      </TableCell>
                      <TableCell align="right" sx={{ ...hideOnPhone, fontVariantNumeric: 'tabular-nums' }}>
                        {o.units}
                      </TableCell>
                      <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums', fontWeight: 600, whiteSpace: 'nowrap' }}>
                        {formatPrice(o.totalCents)}
                        {/* En móvil el estado va bajo el total. */}
                        <Box sx={{ display: { sm: 'none' }, mt: 0.5 }}>{statusChip}</Box>
                      </TableCell>
                      <TableCell sx={hideOnPhone}>{statusChip}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>
    </Stack>
  );
}

export default function AdminDashboard(props: Props) {
  return (
    <AdminShell current="dashboard" title="Dashboard">
      <Dashboard {...props} />
    </AdminShell>
  );
}
