// AI-assisted: see AI-ATTRIBUTION.md
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    // Keep in step with tsconfig.json paths and vitest.config.ts.
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: {
    port: 5173,
    // Vite rejects requests whose Host header it doesn't recognise, which blocks
    // every tunnelled request. Allowing the ngrok domains means a new random
    // tunnel URL works without touching this file.
    allowedHosts: ['.ngrok-free.app', '.ngrok.app', '.ngrok.io'],
    // Over a tunnel the browser reaches the dev server on 443, not 5173, so the
    // HMR socket has to be told where to connect. Set TUNNEL=1 when sharing.
    hmr: process.env.TUNNEL ? { clientPort: 443, protocol: 'wss' } : undefined,
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
  optimizeDeps: {
    exclude: ['@naru/shared'],
  },
});
