import { createTheme } from '@mui/material/styles';

const display = '"Anton", "Impact", sans-serif';
const typewriter = '"Special Elite", "Courier New", monospace';

export const theme = createTheme({
  palette: {
    mode: 'dark',
    primary: { main: '#c1121f', contrastText: '#f4efe6' },
    secondary: { main: '#d9d3c7' },
    background: { default: '#0b0a0c', paper: '#141215' },
    text: { primary: '#ece7df', secondary: '#9c958c' },
    divider: 'rgba(236, 231, 223, 0.12)',
  },
  shape: { borderRadius: 2 },
  typography: {
    fontFamily: '"Inter", system-ui, sans-serif',
    h1: { fontFamily: display, textTransform: 'uppercase', lineHeight: 1, letterSpacing: '0.01em' },
    h2: { fontFamily: display, textTransform: 'uppercase', lineHeight: 1.05 },
    h3: { fontFamily: display, textTransform: 'uppercase' },
    h4: { fontFamily: display, textTransform: 'uppercase', letterSpacing: '0.02em' },
    h5: { fontFamily: display, textTransform: 'uppercase', letterSpacing: '0.02em' },
    h6: { fontFamily: display, textTransform: 'uppercase', letterSpacing: '0.03em' },
    overline: { fontFamily: typewriter, letterSpacing: '0.18em', lineHeight: 1.6 },
    button: { fontWeight: 700, letterSpacing: '0.12em' },
  },
  components: {
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: { root: { borderRadius: 2 } },
    },
    MuiPaper: {
      styleOverrides: {
        root: { backgroundImage: 'none', border: '1px solid rgba(236, 231, 223, 0.08)' },
      },
    },
    MuiToggleButton: {
      styleOverrides: {
        root: {
          fontWeight: 700,
          '&.Mui-selected': { backgroundColor: '#c1121f', color: '#f4efe6' },
          '&.Mui-selected:hover': { backgroundColor: '#9e0f19' },
        },
      },
    },
  },
});
