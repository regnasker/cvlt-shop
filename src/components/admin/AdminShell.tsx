import { useState, type ReactNode } from 'react';
import { actions } from 'astro:actions';
import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import CheckroomOutlinedIcon from '@mui/icons-material/CheckroomOutlined';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import LogoutIcon from '@mui/icons-material/Logout';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import MenuIcon from '@mui/icons-material/Menu';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import SpaceDashboardOutlinedIcon from '@mui/icons-material/SpaceDashboardOutlined';
import AppProviders from '../AppProviders';

const DRAWER_WIDTH = 240;

export type AdminSection = 'dashboard' | 'orders' | 'products' | 'shipping';

const NAV: { key: AdminSection; href: string; label: string; icon: ReactNode }[] = [
  { key: 'dashboard', href: '/cvltist', label: 'Dashboard', icon: <SpaceDashboardOutlinedIcon /> },
  { key: 'orders', href: '/cvltist/pedidos', label: 'Pedidos', icon: <ReceiptLongOutlinedIcon /> },
  { key: 'products', href: '/cvltist/productos', label: 'Productos', icon: <CheckroomOutlinedIcon /> },
  { key: 'shipping', href: '/cvltist/envio', label: 'Envío', icon: <LocalShippingOutlinedIcon /> },
];

async function logout() {
  await actions.admin.logout();
  window.location.assign('/cvltist/login');
}

function DrawerContent({ current }: { current: AdminSection }) {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <Toolbar sx={{ gap: 1 }}>
        <Box component="a" href="/cvltist" sx={{ color: 'inherit', textDecoration: 'none' }}>
          <Typography variant="h5" component="span" sx={{ letterSpacing: '0.12em' }}>
            CVLT
            <Box component="span" sx={{ color: 'primary.main' }}>
              .
            </Box>
          </Typography>
        </Box>
        <Chip label="admin" size="small" variant="outlined" sx={{ fontWeight: 700 }} />
      </Toolbar>
      <Divider />
      <List component="nav" aria-label="Secciones del panel" sx={{ px: 1 }}>
        {NAV.map((item) => (
          <ListItemButton
            key={item.key}
            component="a"
            href={item.href}
            selected={current === item.key}
            aria-current={current === item.key ? 'page' : undefined}
            sx={{
              borderRadius: 1,
              mb: 0.5,
              '&.Mui-selected': { bgcolor: 'rgba(193, 18, 31, 0.16)' },
              '&.Mui-selected .MuiListItemIcon-root': { color: 'primary.light' },
            }}
          >
            <ListItemIcon sx={{ minWidth: 40 }}>{item.icon}</ListItemIcon>
            <ListItemText primary={item.label} />
          </ListItemButton>
        ))}
      </List>
      <Box sx={{ flex: 1 }} />
      <Divider />
      <List sx={{ px: 1 }}>
        <ListItemButton component="a" href="/" target="_blank" rel="noopener" sx={{ borderRadius: 1 }}>
          <ListItemIcon sx={{ minWidth: 40 }}>
            <OpenInNewIcon />
          </ListItemIcon>
          <ListItemText primary="Ver tienda" />
        </ListItemButton>
        <ListItemButton onClick={logout} sx={{ borderRadius: 1 }}>
          <ListItemIcon sx={{ minWidth: 40 }}>
            <LogoutIcon />
          </ListItemIcon>
          <ListItemText primary="Cerrar sesión" />
        </ListItemButton>
      </List>
    </Box>
  );
}

interface Props {
  current: AdminSection;
  title: string;
  /** Botones a la derecha de la barra superior. */
  actions?: ReactNode;
  children: ReactNode;
}

/** Marco común del panel: navegación lateral fija en escritorio y desplegable en móvil. */
export default function AdminShell({ current, title, actions: toolbarActions, children }: Props) {
  const [mobileOpen, setMobileOpen] = useState(false);
  return (
    <AppProviders>
      <Box sx={{ display: 'flex', minHeight: '100vh' }}>
        <AppBar
          position="fixed"
          elevation={0}
          sx={{
            width: { md: `calc(100% - ${DRAWER_WIDTH}px)` },
            ml: { md: `${DRAWER_WIDTH}px` },
            bgcolor: 'rgba(11, 10, 12, 0.85)',
            backdropFilter: 'blur(8px)',
            border: 0,
            borderBottom: 1,
            borderColor: 'divider',
          }}
        >
          <Toolbar sx={{ gap: 1.5 }}>
            <IconButton
              color="inherit"
              edge="start"
              onClick={() => setMobileOpen(true)}
              aria-label="Abrir navegación"
              sx={{ display: { md: 'none' } }}
            >
              <MenuIcon />
            </IconButton>
            <Typography variant="h6" component="h1" noWrap sx={{ flex: 1, minWidth: 0 }}>
              {title}
            </Typography>
            {toolbarActions}
          </Toolbar>
        </AppBar>

        <Box sx={{ width: { md: DRAWER_WIDTH }, flexShrink: { md: 0 } }}>
          <Drawer
            variant="temporary"
            open={mobileOpen}
            onClose={() => setMobileOpen(false)}
            slotProps={{ root: { keepMounted: true } }}
            sx={{ display: { xs: 'block', md: 'none' }, '& .MuiDrawer-paper': { width: DRAWER_WIDTH } }}
          >
            <DrawerContent current={current} />
          </Drawer>
          <Drawer
            variant="permanent"
            open
            sx={{
              display: { xs: 'none', md: 'block' },
              '& .MuiDrawer-paper': { width: DRAWER_WIDTH, boxSizing: 'border-box', borderTop: 0, borderBottom: 0, borderLeft: 0 },
            }}
          >
            <DrawerContent current={current} />
          </Drawer>
        </Box>

        <Box
          component="main"
          sx={{ flexGrow: 1, minWidth: 0, px: { xs: 2, sm: 3, md: 4 }, pb: 6 }}
        >
          <Toolbar />
          <Box sx={{ pt: { xs: 2, md: 3 }, maxWidth: 1280, mx: 'auto' }}>{children}</Box>
        </Box>
      </Box>
    </AppProviders>
  );
}
