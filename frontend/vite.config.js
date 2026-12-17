import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The browser talks only to Vite (port 3000). Vite forwards /api/* to the Express server (port 5000),
// so the HTTP-only session cookie is first-party and no CORS is needed.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    strictPort: true,
    open: true,
    proxy: { '/api': { target: 'http://localhost:5000', changeOrigin: false } }
  }
});
