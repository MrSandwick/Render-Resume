import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'

export default defineConfig({
  plugins: [
    react(),
    tailwind()],
  server: {
		proxy: {
			'/api': {
				target: 'http://localhost:5050', // the local API; it serves /api/..., so the path is passed on as it is (like nginx does)
				changeOrigin: true,
			},
		},
	},
})