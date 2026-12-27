import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// GitHub Pages sirve el proyecto en https://<usuario>.github.io/parques/
export default defineConfig(({ mode }) => ({
  base: mode === 'production' ? '/parques/' : '/',
  plugins: [react(), tailwindcss()],
}))
