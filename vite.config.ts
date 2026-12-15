import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// BASE_PATH ustawia GitHub Action (np. "/toolhive-landing/" dla adresu użytkownik.github.io/toolhive-landing/).
// Lokalnie (npm run dev) zostaje "/".
export default defineConfig({
  base: process.env.BASE_PATH ?? '/',
  plugins: [react()],
})
