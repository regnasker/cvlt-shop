import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Box from '@mui/material/Box';
import { SIZES, type Product } from '../../lib/product';

/** Unidades por talla. Las tallas a 0 se ven tachadas: no disponibles. */
export default function StockChips({ stock }: { stock: Product['stock'] }) {
  return (
    <Stack direction="row" sx={{ gap: 0.5, flexWrap: 'wrap' }}>
      {SIZES.map((size) => {
        const qty = stock[size];
        const out = qty === 0;
        return (
          <Tooltip key={size} title={out ? `Talla ${size}: no disponible` : `Talla ${size}: ${qty} uds.`}>
            <Box
              component="span"
              sx={{
                display: 'inline-flex',
                gap: 0.5,
                alignItems: 'baseline',
                px: 0.75,
                py: 0.25,
                fontSize: 12,
                borderRadius: 0.5,
                border: 1,
                borderColor: out ? 'divider' : 'rgba(236, 231, 223, 0.24)',
                color: out ? 'text.disabled' : 'text.primary',
                textDecoration: out ? 'line-through' : 'none',
                fontVariantNumeric: 'tabular-nums',
                whiteSpace: 'nowrap',
              }}
            >
              <strong>{size}</strong>
              {qty}
            </Box>
          </Tooltip>
        );
      })}
    </Stack>
  );
}
