import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/Proyecto_ordenes_compra': {
        target: 'http://localhost:81',
        changeOrigin: true,
        secure: false,
      }
    }
  }
})
