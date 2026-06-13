import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    host: true,            // listen on 0.0.0.0 so mobile/LAN can reach it
    allowedHosts: 'all',   // allow VS Code port-forward / ngrok hostnames
    proxy: {
      // All /api/* requests are proxied from Vite → backend
      // This means mobile only needs one forwarded port (5173)
      // and there are zero CORS issues.
      '/api': {
        target: 'http://localhost:5001',
        changeOrigin: true,
        secure: false,
      },
      '/socket.io': {
        target: 'http://localhost:5001',
        changeOrigin: true,
        ws: true,           // proxy WebSocket (Socket.IO) too
        secure: false,
      },
    },
  },
  resolve: {
    extensions: ['.jsx', '.js', '.tsx', '.ts'],
  },
});
