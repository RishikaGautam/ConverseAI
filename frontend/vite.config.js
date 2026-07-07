import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    // Build into backend/static so FastAPI can serve the app from one process
    outDir: "../backend/static",
    emptyOutDir: true,
  },
})
