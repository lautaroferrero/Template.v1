import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@models': fileURLToPath(new URL('./src/models', import.meta.url)),
      '@viewmodels': fileURLToPath(new URL('./src/viewmodels', import.meta.url)),
      '@views': fileURLToPath(new URL('./src/views', import.meta.url)),
      '@coordinators': fileURLToPath(new URL('./src/coordinators', import.meta.url)),
      '@services': fileURLToPath(new URL('./src/models/services', import.meta.url)),
      '@utils': fileURLToPath(new URL('./src/utils', import.meta.url)),
      '@hooks': fileURLToPath(new URL('./src/hooks', import.meta.url)),
      '@config': fileURLToPath(new URL('./src/config', import.meta.url)),
    },
  },
});
