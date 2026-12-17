import { useEffect, useRef, useState } from 'react';
import AppBar from '@mui/material/AppBar';
import Badge from '@mui/material/Badge';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import IconButton from '@mui/material/IconButton';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import SearchIcon from '@mui/icons-material/Search';
import ShoppingBagOutlinedIcon from '@mui/icons-material/ShoppingBagOutlined';
import AppProviders from '../AppProviders';
import HeaderSearch from '../HeaderSearch';
import { useCart } from '../useCart';
import { computeTotals } from '../../stores/cart';
import type { Product } from '../../lib/product';

const NAV = [
  { href: '/', label: 'Novedad' },
  { href: '/camisetas', label: 'Camisetas' },
];

const EASE = 'cubic-bezier(0.2, 0.8, 0.2, 1)';
const DURATION = 380; // ms

/** Transición de visibilidad: se muestra al instante y se oculta al terminar el fundido. */
const visibilityTransition = (visible: boolean) =>
  `visibility 0s linear ${visible ? 0 : DURATION}ms`;

interface Props {
  currentPath: string;
  /** Catálogo para el buscador y para resolver el carrito. */
  catalog: Product[];
}

function HeaderBar({ currentPath, catalog }: Props) {
  const { lines } = useCart(catalog);
  const { itemCount } = computeTotals(lines);
  const [searchOpen, setSearchOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const isActive = (href: string) =>
    href === '/' ? currentPath === '/' : currentPath.startsWith(href);

  useEffect(() => {
    if (searchOpen) inputRef.current?.focus({ preventScroll: true });
  }, [searchOpen]);

  const closeSearch = () => {
    setSearchOpen(false);
    // Devolver el foco a la lupa cuando vuelva a ser interactiva.
    requestAnimationFrame(() => triggerRef.current?.focus());
  };

  return (
    <AppBar
      position="sticky"
      elevation={0}
      sx={{
        bgcolor: 'rgba(11, 10, 12, 0.82)',
        backdropFilter: 'blur(8px)',
        borderBottom: 1,
        borderColor: 'divider',
        borderTop: 0,
        borderLeft: 0,
        borderRight: 0,
      }}
    >
      <Container maxWidth="lg">
        <Toolbar disableGutters sx={{ gap: { xs: 1, sm: 2 } }}>
          <Box component="a" href="/" sx={{ color: 'inherit', textDecoration: 'none', flexShrink: 0 }}>
            <Typography
              variant="h4"
              component="span"
              sx={{ letterSpacing: '0.12em', fontSize: { xs: 28, sm: 34 } }}
            >
              CVLT
              <Box component="span" sx={{ color: 'primary.main' }}>
                .
              </Box>
            </Typography>
            <Typography
              variant="overline"
              component="span"
              color="text.secondary"
              sx={{ display: { xs: 'none', md: 'inline' }, ml: 1.5, fontSize: 10 }}
            >
              camisetas de culto
            </Typography>
          </Box>

          {/* Zona intercambiable: navegación ⇄ buscador, superpuestos. */}
          <Box
            sx={{
              position: 'relative',
              flex: 1,
              minWidth: 0,
              alignSelf: 'stretch',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-end',
            }}
          >
            <Box
              inert={searchOpen}
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: { xs: 0, sm: 0.5 },
                opacity: searchOpen ? 0 : 1,
                transform: searchOpen ? 'translateX(-16px)' : 'none',
                visibility: searchOpen ? 'hidden' : 'visible',
                transition: `opacity ${DURATION * 0.6}ms ease, transform ${DURATION}ms ${EASE}, ${visibilityTransition(!searchOpen)}`,
                '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
              }}
            >
              <Box component="nav" aria-label="Principal" sx={{ display: 'flex' }}>
                {NAV.map(({ href, label }) => (
                  <Button
                    key={href}
                    href={href}
                    color={isActive(href) ? 'primary' : 'inherit'}
                    aria-current={isActive(href) ? 'page' : undefined}
                    sx={{
                      minWidth: 0,
                      px: { xs: 1, sm: 1.5 },
                      fontSize: { xs: 12, sm: 14 },
                      letterSpacing: { xs: '0.06em', sm: '0.12em' },
                    }}
                  >
                    {label}
                  </Button>
                ))}
              </Box>
              <IconButton
                ref={triggerRef}
                color="inherit"
                onClick={() => setSearchOpen(true)}
                aria-label="Buscar"
                aria-expanded={searchOpen}
                aria-controls="site-search"
              >
                <SearchIcon />
              </IconButton>
            </Box>

            <Box
              id="site-search"
              sx={{
                position: 'absolute',
                top: 0,
                bottom: 0,
                right: 0,
                width: { xs: '100%', sm: 'min(100%, 520px)' },
                display: 'flex',
                alignItems: 'center',
                clipPath: searchOpen ? 'inset(0 0 0 0)' : 'inset(0 0 0 100%)',
                opacity: searchOpen ? 1 : 0,
                visibility: searchOpen ? 'visible' : 'hidden',
                transition: `clip-path ${DURATION}ms ${EASE}, opacity ${DURATION * 0.6}ms ease, ${visibilityTransition(searchOpen)}`,
                '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
              }}
            >
              <HeaderSearch open={searchOpen} onClose={closeSearch} inputRef={inputRef} catalog={catalog} />
            </Box>
          </Box>

          <IconButton
            href="/checkout"
            color={currentPath.startsWith('/checkout') ? 'primary' : 'inherit'}
            aria-label={`Cesta, ${itemCount} artículos`}
            sx={{ flexShrink: 0 }}
          >
            <Badge badgeContent={itemCount} color="primary">
              <ShoppingBagOutlinedIcon />
            </Badge>
          </IconButton>
        </Toolbar>
      </Container>
    </AppBar>
  );
}

export default function Header(props: Props) {
  return (
    <AppProviders>
      <HeaderBar {...props} />
    </AppProviders>
  );
}
