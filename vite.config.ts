import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Relative base keeps the production build portable across GitHub Pages,
// Vercel and any static file host.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1200,
  },
})
