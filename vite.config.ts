import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // Dev-server proxy: the CORS solution (Task 3).
    //
    // The browser only ever talks to THIS origin (localhost:5173),
    // so cross-origin rules (CORS) never come into play. Requests
    // starting with /api are relayed to the Course Enrollment API:
    //
    //   browser calls:  /api/courses?limit=10
    //   API receives:   /courses?limit=10   (prefix stripped by `rewrite`)
    //
    // This config applies to `vite dev` only; it changes nothing in
    // courses-api. If the app is ever deployed separately from the
    // API, the same job must be done by the host or a CORS header
    // on the API.
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
})
