import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          const normalized = id.replace(/\\/g, '/');
          if (normalized.includes('vite/preload-helper') || normalized.includes('commonjsHelpers')) {
            return 'vendor-react';
          }
          if (!normalized.includes('node_modules')) return undefined;
          if (
            normalized.includes('/node_modules/react/') ||
            normalized.includes('/node_modules/react-dom/') ||
            normalized.includes('/node_modules/scheduler/')
          ) {
            return 'vendor-react';
          }
          if (
            normalized.includes('/node_modules/three/') ||
            normalized.includes('/node_modules/three-stdlib/') ||
            normalized.includes('/node_modules/@react-three/') ||
            normalized.includes('/node_modules/troika-') ||
            normalized.includes('/node_modules/maath/')
          ) {
            return 'vendor-three';
          }
          if (normalized.includes('/node_modules/postprocessing/')) {
            return 'vendor-post';
          }
          if (normalized.includes('/node_modules/satellite.js/')) {
            return 'vendor-orbit';
          }
          return undefined;
        },
      },
    },
  },
});
