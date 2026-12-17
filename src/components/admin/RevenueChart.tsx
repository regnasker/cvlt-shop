import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import Box from '@mui/material/Box';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import { formatPrice } from '../../lib/format';
import type { DayPoint } from './salesStats';

// Serie única: un solo color, sin leyenda (el título dice qué se pinta).
// #d9293a es el rojo de marca un paso más claro: el #c1121f se queda en 2,99:1
// sobre la superficie y no llega al 3:1 que exige una marca de datos.
const BAR = '#d9293a';
const BAR_ACTIVE = '#e0434f';
const GRID = 'rgba(236, 231, 223, 0.08)';
const AXIS_TEXT = '#9c958c';

const HEIGHT = 240;
const M = { top: 12, right: 8, bottom: 28, left: 56 };
const MAX_BAR = 24;
const GAP = 2;

const dayLabel = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const dayLong = new Intl.DateTimeFormat('es-ES', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
});
const euros = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0 });
const eurosCompact = new Intl.NumberFormat('es-ES', { notation: 'compact', maximumFractionDigits: 1 });
const asDate = (day: string) => new Date(`${day}T00:00:00Z`);
/** «viernes, 11 de diciembre» → «Viernes, 11 de diciembre». */
const longDay = (day: string) => {
  const text = dayLong.format(asDate(day));
  return text.charAt(0).toUpperCase() + text.slice(1);
};

/** Paso "redondo" (1, 2, 5 × 10ⁿ) para ~4 marcas en el eje. */
function niceTicks(max: number): number[] {
  if (max <= 0) return [0];
  const raw = max / 4;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * pow).find((s) => s >= raw)!;
  const top = Math.ceil(max / step) * step;
  return Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step);
}

/** Una sola regla por eje: completas por debajo de 10.000 y compactas a partir de ahí. */
const tickFormatter = (top: number) => (v: number) =>
  `${top >= 10_000 ? eurosCompact.format(v) : euros.format(v)} €`;

/** Barra con el extremo de datos redondeado (4 px) y la base recta. */
function barPath(x: number, y: number, w: number, h: number): string {
  const r = Math.min(4, w / 2, h);
  return `M${x},${y + h} V${y + r} Q${x},${y} ${x + r},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${y + h} Z`;
}

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

export function RevenueTable({ data }: { data: DayPoint[] }) {
  return (
    <TableContainer sx={{ maxHeight: 320 }}>
      <Table size="small" stickyHeader aria-label="Ingresos netos por día">
        <TableHead>
          <TableRow>
            <TableCell>Día</TableCell>
            <TableCell align="right">Pedidos</TableCell>
            <TableCell align="right">Ingresos netos</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {[...data].reverse().map((d) => (
            <TableRow key={d.day}>
              <TableCell>{longDay(d.day)}</TableCell>
              <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>
                {d.orders}
              </TableCell>
              <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>
                {formatPrice(d.netCents)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

export default function RevenueChart({ data }: { data: DayPoint[] }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [active, setActive] = useState<number | null>(null);

  const n = data.length;
  const plotW = Math.max(0, width - M.left - M.right);
  const plotH = HEIGHT - M.top - M.bottom;
  const band = n ? plotW / n : 0;
  const barW = Math.max(1, Math.min(MAX_BAR, band - GAP));
  const ticks = niceTicks(Math.max(...data.map((d) => d.netCents / 100), 0));
  const top = ticks.at(-1) || 1;
  const fmtTick = tickFormatter(top);
  const y = (euros: number) => M.top + plotH - (euros / top) * plotH;
  const labelEvery = Math.max(1, Math.ceil(n / Math.max(2, Math.floor(plotW / 64))));

  const indexAt = (clientX: number, el: Element) => {
    const x = clientX - el.getBoundingClientRect().left - M.left;
    return x < 0 || x > plotW ? null : Math.min(n - 1, Math.floor(x / band));
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => setActive(indexAt(e.clientX, e.currentTarget));
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const keys: Record<string, (i: number) => number> = {
      ArrowRight: (i) => Math.min(n - 1, i + 1),
      ArrowLeft: (i) => Math.max(0, i - 1),
      Home: () => 0,
      End: () => n - 1,
    };
    if (!keys[e.key]) return;
    e.preventDefault();
    setActive((i) => keys[e.key](i ?? n - 1));
  };

  const point = active !== null ? data[active] : null;
  const tipX = active !== null ? M.left + band * active + band / 2 : 0;
  const total = data.reduce((s, d) => s + d.netCents, 0);

  return (
    <Box
      ref={ref}
      tabIndex={0}
      role="group"
      aria-roledescription="gráfico de barras"
      aria-label={`Ingresos netos por día, ${n} días, total ${formatPrice(total)}. Usa las flechas para recorrer los días.`}
      onPointerMove={onPointerMove}
      onPointerLeave={() => setActive(null)}
      onFocus={() => setActive((i) => i ?? n - 1)}
      onBlur={() => setActive(null)}
      onKeyDown={onKeyDown}
      sx={{
        position: 'relative',
        height: HEIGHT,
        outline: 'none',
        borderRadius: 1,
        '&:focus-visible': { boxShadow: (t) => `0 0 0 2px ${t.palette.primary.main}` },
      }}
    >
      {width > 0 && (
        <svg width={width} height={HEIGHT} aria-hidden="true" style={{ display: 'block' }}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={M.left} x2={width - M.right} y1={y(t)} y2={y(t)} stroke={GRID} strokeWidth={1} />
              <text
                x={M.left - 8}
                y={y(t)}
                dy="0.32em"
                textAnchor="end"
                fontSize={11}
                fill={AXIS_TEXT}
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                {fmtTick(t)}
              </text>
            </g>
          ))}
          {data.map((d, i) => {
            const h = ((d.netCents / 100) / top) * plotH;
            const x = M.left + band * i + (band - barW) / 2;
            return h > 0 ? (
              <path key={d.day} d={barPath(x, M.top + plotH - h, barW, h)} fill={i === active ? BAR_ACTIVE : BAR} />
            ) : null;
          })}
          {data.map((d, i) =>
            i % labelEvery === (n - 1) % labelEvery ? (
              <text
                key={d.day}
                x={M.left + band * i + band / 2}
                y={HEIGHT - 8}
                textAnchor="middle"
                fontSize={11}
                fill={AXIS_TEXT}
              >
                {dayLabel.format(asDate(d.day))}
              </text>
            ) : null,
          )}
          {active !== null && (
            <line
              x1={tipX}
              x2={tipX}
              y1={M.top}
              y2={M.top + plotH}
              stroke="rgba(236, 231, 223, 0.25)"
              strokeWidth={1}
            />
          )}
        </svg>
      )}
      {point && (
        <Box
          role="status"
          sx={{
            position: 'absolute',
            top: 0,
            left: Math.min(Math.max(tipX, 80), Math.max(80, width - 80)),
            transform: 'translateX(-50%)',
            pointerEvents: 'none',
            bgcolor: 'background.paper',
            border: 1,
            borderColor: 'divider',
            borderRadius: 1,
            px: 1.5,
            py: 1,
            boxShadow: 6,
            whiteSpace: 'nowrap',
          }}
        >
          <Typography sx={{ fontWeight: 700, fontSize: 16 }}>{formatPrice(point.netCents)}</Typography>
          <Typography variant="caption" color="text.secondary" component="p">
            {longDay(point.day)}
          </Typography>
          <Typography variant="caption" color="text.secondary" component="p">
            {point.orders} {point.orders === 1 ? 'pedido' : 'pedidos'}
          </Typography>
        </Box>
      )}
    </Box>
  );
}
