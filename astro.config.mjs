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
    },
  },
});
