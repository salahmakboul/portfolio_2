import { existsSync } from 'node:fs'
import path from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The CV button only exists when the file exists. Drop the PDFs in public/cv and rebuild.
const cv = (l: string) => existsSync(path.resolve(__dirname, `public/cv/CV_Salah_Eddine_Makboul_${l}.pdf`))

export default defineConfig({
  base: './',
  plugins: [react()],
  server: { port: 3000 },
  define: { __CV__: JSON.stringify({ en: cv('EN'), fr: cv('FR') }), __GUEST__: existsSync(path.resolve(__dirname, 'public/local/ruler.glb')), __ANTHEM__: existsSync(path.resolve(__dirname, 'public/local/throne.mp3')) },
  resolve: { alias: { '@': path.resolve(__dirname, './src') } },
  // three.js is one lazy chunk by design; it never blocks the first text.
  build: { chunkSizeWarningLimit: 800 },
})
