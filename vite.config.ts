import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: { port: 5173, host: true },
  preview: { port: 4173, host: true },
  build: { target: 'es2022' },
  resolve: {
    alias: [
      // React elimina las llamadas a <Profiler onRender> en la build de
      // producción. Usamos la build de profiling para que el monitor de
      // rendimiento mida exactamente lo mismo en desarrollo y en producción.
      { find: /^react-dom\/client$/, replacement: 'react-dom/profiling' },
    ],
  },
});
