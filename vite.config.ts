import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/react') || id.includes('node_modules/scheduler')) {
            return 'react-vendor';
          }
          if (id.includes('node_modules/lucide-react')) {
            return 'icons-vendor';
          }
          if (id.includes('node_modules/@supabase/')) {
            return 'supabase-vendor';
          }
          if (id.includes('node_modules/@sentry/')) {
            return 'sentry-vendor';
          }
          if (id.includes('/src/data/events/')) {
            return 'events-data';
          }
          if (id.includes('/src/data/')) {
            return 'world-data';
          }
          if (id.includes('/src/engine/')) {
            return 'game-engine';
          }
          if (id.includes('/src/components/modals/AdminDashboardModal')) {
            return 'admin-ui';
          }
          if (id.includes('/src/components/modals/DevPanelModal')) {
            return 'dev-ui';
          }
          if (id.includes('/src/components/modals/')) {
            return 'modals-ui';
          }
          return undefined;
        },
      },
    },
  },
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: false,
  },
  preview: {
    host: '127.0.0.1',
    port: 4173,
  },
});
