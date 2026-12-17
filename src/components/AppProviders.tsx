import type { ReactNode } from 'react';
import { ThemeProvider } from '@mui/material/styles';
import { theme } from '../theme';

/**
 * Cada isla de Astro es un árbol de React independiente: todas deben envolverse
 * aquí para recibir el tema. Los estilos globales (fondo, fuentes) viven en
 * src/styles/global.css, por eso no usamos CssBaseline en cada isla.
 */
export default function AppProviders({ children }: { children: ReactNode }) {
  return <ThemeProvider theme={theme}>{children}</ThemeProvider>;
}
