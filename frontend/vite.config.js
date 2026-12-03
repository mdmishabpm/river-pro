import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: false,
    // Local dev without `vercel dev`: forward /api to the FastAPI backend.
    proxy: {
      '/api': 'http://127.0.0.1:8000',
    },
  },
  preview: {
    port: 4173,
  },
  build: {
    target: 'es2022',
    // Charts are loaded through lazy routes; keep the warning threshold realistic.
    chunkSizeWarningLimit: 900,
  },
})
