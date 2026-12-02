import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const apiProxy = {
  // Trailing slash matters: a bare '/api' would also capture the /api-keys page.
  '^/api/': {
    target: 'https://uptime-tracker-api.onrender.com',
    changeOrigin: true,
    // Also proxy the live-updates WebSocket (/api/v1/ws).
    ws: true,
    rewrite: (path: string) => path.replace(/^\/api/, ''),
  },
};

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: { proxy: apiProxy },
  preview: { proxy: apiProxy },
});