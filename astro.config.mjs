// @ts-check
import { defineConfig, envField } from 'astro/config';
import react from '@astrojs/react';
import node from '@astrojs/node';

// https://astro.build/config
export default defineConfig({
  // El catálogo vive en SQLite y el panel /cvltist escribe en él: todo se
  // renderiza bajo demanda en un servidor Node.
  output: 'server',
  adapter: node({ mode: 'standalone' }),
  integrations: [react()],
  env: {
    schema: {
      ADMIN_PASSWORD: envField.string({ context: 'server', access: 'secret', min: 12 }),
      DATABASE_PATH: envField.string({ context: 'server', access: 'secret', default: './data/cvlt.db' }),
      UPLOADS_DIR: envField.string({ context: 'server', access: 'secret', default: './data/uploads' }),
      // Correo de pedidos. Sin SMTP_URL (p. ej. smtps://usuario:clave@smtp.ejemplo.com) los
      // correos se guardan como .eml en MAIL_OUTBOX_DIR en vez de enviarse.
      SMTP_URL: envField.string({ context: 'server', access: 'secret', optional: true }),
      MAIL_FROM: envField.string({ context: 'server', access: 'secret', default: 'CVLT <pedidos@cvlt.local>' }),
      MAIL_OUTBOX_DIR: envField.string({ context: 'server', access: 'secret', default: './data/outbox' }),
      // URL pública de la tienda, para los enlaces de los correos (p. ej. https://cvlt.shop).
      SITE_URL: envField.string({ context: 'server', access: 'secret', optional: true, url: true }),
    },
  },
});
