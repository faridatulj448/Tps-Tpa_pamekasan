import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',  // Izinkan akses dari HP / perangkat lain di jaringan yang sama
    port: 5173,
  },
})
