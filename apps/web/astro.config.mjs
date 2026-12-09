// @ts-check
import { defineConfig, sessionDrivers } from 'astro/config';
import react from '@astrojs/react';
import node from '@astrojs/node';

const apiOrigin = process.env.API_ORIGIN || 'http://127.0.0.1:8180';

export default defineConfig({
  output: 'server',
  integrations: [react()],
  adapter: node({
    mode: 'standalone'
  }),
  session: {
    driver: sessionDrivers.lruCache()
  },
  server: {
    host: '127.0.0.1',
    port: 5173
  },
  vite: {
    server: {
      proxy: {
        '/api': {
          target: apiOrigin,
          changeOrigin: true,
          ws: true
        }
      }
    }
  }
});
