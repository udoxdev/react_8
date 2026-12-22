import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Усі запити на /api Vite пересилає на наш сервер (порт 3001) — CORS не потрібен
export default defineConfig({
  plugins: [react()],
  server: { proxy: { '/api': 'http://localhost:3001' } }
})
