import { useState, type SubmitEvent } from 'react';
import { actions } from 'astro:actions';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import AppProviders from '../../AppProviders';

export default function AdminLogin({ next }: { next: string }) {
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event: SubmitEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const { error } = await actions.admin.login({ password });
    if (error) {
      setError(error.message);
      setBusy(false);
      return;
    }
    window.location.assign(next);
  };

  return (
    <AppProviders>
      <Box sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center', p: 2 }}>
        <Paper component="form" onSubmit={submit} sx={{ p: { xs: 3, sm: 5 }, width: '100%', maxWidth: 400 }}>
          <Stack spacing={3}>
            <Box>
              <Typography variant="h3" component="p" sx={{ letterSpacing: '0.12em' }}>
                CVLT
                <Box component="span" sx={{ color: 'primary.main' }}>
                  .
                </Box>
              </Typography>
              <Typography variant="h6" component="h1" color="text.secondary">
                Panel de administración
              </Typography>
            </Box>
            {error && <Alert severity="error">{error}</Alert>}
            <TextField
              label="Contraseña"
              type={show ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              autoFocus
              required
              fullWidth
              slotProps={{
                input: {
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        onClick={() => setShow((s) => !s)}
                        edge="end"
                        aria-label={show ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                      >
                        {show ? <VisibilityOffIcon /> : <VisibilityIcon />}
                      </IconButton>
                    </InputAdornment>
                  ),
                },
              }}
            />
            <Button type="submit" variant="contained" size="large" disabled={busy || !password}>
              {busy ? 'Entrando…' : 'Entrar'}
            </Button>
          </Stack>
        </Paper>
      </Box>
    </AppProviders>
  );
}
