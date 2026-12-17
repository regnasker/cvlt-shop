import { useMemo, useRef, useState, type Ref } from 'react';
import Autocomplete from '@mui/material/Autocomplete';
import Box from '@mui/material/Box';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import Popper, { type PopperProps } from '@mui/material/Popper';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import CloseIcon from '@mui/icons-material/Close';
import SearchIcon from '@mui/icons-material/Search';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { filmLabel, finalPriceCents, type Product } from '../lib/product';
import { formatPrice } from '../lib/format';
import { catalogSearchUrl, searchProducts } from '../lib/search';
import ProductImage from './ProductImage';

const MAX_SUGGESTIONS = 5;

type Option = { kind: 'product'; product: Product } | { kind: 'all'; count: number };

/**
 * Autocomplete fija el ancho del desplegable al del input; en móvil el input
 * es estrecho, así que lo liberamos y lo alineamos a la derecha.
 */
function ResultsPopper(props: PopperProps) {
  return (
    <Popper
      {...props}
      placement="bottom-end"
      style={{ ...props.style, width: undefined }}
      modifiers={[
        { name: 'offset', options: { offset: [0, 12] } },
        { name: 'preventOverflow', options: { padding: 8 } },
      ]}
      sx={{ zIndex: 'modal', width: { xs: 'calc(100vw - 16px)', sm: 440 } }}
    />
  );
}

interface Props {
  /** Si está oculto se marca `inert`: fuera del orden de tabulación y de los lectores de pantalla. */
  open: boolean;
  onClose: () => void;
  inputRef: Ref<HTMLInputElement>;
  catalog: Product[];
}

export default function HeaderSearch({ open, onClose, inputRef, catalog }: Props) {
  const [query, setQuery] = useState('');
  const [popupOpen, setPopupOpen] = useState(false);
  const highlighted = useRef<Option | null>(null);

  const results = useMemo(() => searchProducts(query, catalog), [query, catalog]);
  const hasQuery = query.trim() !== '';
  const options: Option[] = useMemo(
    () => [
      ...results.slice(0, MAX_SUGGESTIONS).map((product) => ({ kind: 'product' as const, product })),
      ...(results.length > 0 ? [{ kind: 'all' as const, count: results.length }] : []),
    ],
    [results],
  );

  const go = (option: Option | string) => {
    if (typeof option === 'string') {
      if (option.trim()) window.location.assign(catalogSearchUrl(option));
    } else if (option.kind === 'all') {
      window.location.assign(catalogSearchUrl(query));
    } else {
      window.location.assign(`/camisetas#${option.product.id}`);
    }
  };

  const close = () => {
    setQuery('');
    setPopupOpen(false);
    onClose();
  };

  return (
    <Box role="search" inert={!open} sx={{ width: '100%' }}>
      <Autocomplete
        options={options}
        value={null}
        inputValue={query}
        onInputChange={(_, value, reason) => {
          if (reason !== 'reset') setQuery(value);
        }}
        onChange={(_, option) => option && go(option)}
        onHighlightChange={(_, option) => {
          highlighted.current = option;
        }}
        open={popupOpen && hasQuery}
        onOpen={() => setPopupOpen(true)}
        onClose={() => setPopupOpen(false)}
        onKeyDown={(event) => {
          // Enter sin sugerencia resaltada → búsqueda completa en el catálogo.
          if (event.key === 'Enter' && !highlighted.current && hasQuery) {
            (event as typeof event & { defaultMuiPrevented: boolean }).defaultMuiPrevented = true;
            go(query);
          }
          // Escape con el desplegable ya cerrado → cerrar el buscador.
          if (event.key === 'Escape' && !(popupOpen && hasQuery)) {
            (event as typeof event & { defaultMuiPrevented: boolean }).defaultMuiPrevented = true;
            close();
          }
        }}
        filterOptions={(x) => x}
        getOptionLabel={(o) => (o.kind === 'product' ? o.product.name : query)}
        getOptionKey={(o) => (o.kind === 'product' ? o.product.id : '__all')}
        isOptionEqualToValue={(a, b) => a === b}
        noOptionsText={`Nada en la cripta para «${query.trim()}»`}
        clearOnBlur={false}
        forcePopupIcon={false}
        fullWidth
        slots={{ popper: ResultsPopper }}
        slotProps={{ paper: { elevation: 8 }, listbox: { sx: { maxHeight: '70vh' } } }}
        renderOption={({ key, ...props }, option) =>
          option.kind === 'product' ? (
            <Box component="li" key={key} {...props} sx={{ gap: 1.5, py: '8px !important' }}>
              <Box sx={{ width: 44, flexShrink: 0, bgcolor: '#0b0a0c', border: 1, borderColor: 'divider' }}>
                <ProductImage product={option.product} decorative />
              </Box>
              <Box sx={{ minWidth: 0, flex: 1 }}>
                <Typography noWrap sx={{ fontWeight: 700 }}>
                  {option.product.name}
                </Typography>
                <Typography variant="caption" color="text.secondary" noWrap component="p">
                  {filmLabel(option.product) || option.product.tagline}
                </Typography>
              </Box>
              <Typography sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>
                {formatPrice(finalPriceCents(option.product))}
              </Typography>
            </Box>
          ) : (
            <Box
              component="li"
              key={key}
              {...props}
              sx={{
                borderTop: 1,
                borderColor: 'divider',
                color: 'primary.light',
                fontWeight: 700,
                justifyContent: 'space-between !important',
              }}
            >
              Ver todos los resultados ({option.count})
              <ArrowForwardIcon fontSize="small" />
            </Box>
          )
        }
        renderInput={(params) => (
          <TextField
            {...params}
            variant="standard"
            placeholder="Buscar camiseta o película…"
            inputRef={inputRef}
            slotProps={{
              ...params.slotProps,
              htmlInput: {
                ...params.slotProps.htmlInput,
                'aria-label': 'Buscar camisetas por nombre',
                enterKeyHint: 'search',
              },
              input: {
                ...params.slotProps.input,
                disableUnderline: false,
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon sx={{ color: 'text.secondary' }} />
                  </InputAdornment>
                ),
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton edge="end" size="small" onClick={close} aria-label="Cerrar búsqueda">
                      <CloseIcon />
                    </IconButton>
                  </InputAdornment>
                ),
              },
            }}
            sx={{
              '& .MuiInputBase-root': { fontSize: { xs: 15, sm: 16 }, py: 0.5 },
              '& .MuiInput-underline:before': { borderBottomColor: 'divider' },
              '& .MuiInput-underline:after': { borderBottomColor: 'primary.main' },
            }}
          />
        )}
      />
    </Box>
  );
}
