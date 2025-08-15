import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    port: 3000,
    // Only use proxy if VITE_API_URL is not a full URL (starts with http)
    ...(process.env.VITE_API_URL && !process.env.VITE_API_URL.startsWith('http') ? {
      proxy: {
        '/api': {
          target: 'http://localhost:3001',
          changeOrigin: true,
        },
      },
    } : {}),
  },
})
