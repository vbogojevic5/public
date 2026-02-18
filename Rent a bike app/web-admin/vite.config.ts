import path from 'path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Use single global .env from repo root
const rootDir = path.resolve(__dirname, '..');

export default defineConfig({
  plugins: [react()],
  envDir: rootDir,
  envPrefix: 'VITE_',
  server: {
    port: 3000,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
});
