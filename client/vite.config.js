import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { APP_CONFIG } from './src/config/app.js';

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'inject-page-title',
      transformIndexHtml: (html) => html.replace('%PAGE_TITLE%', APP_CONFIG.pageTitle),
    },
  ],
  server: {
    port: 5173,
    proxy: { '/api': 'http://localhost:4000' },
  },
});
