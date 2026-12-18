import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/
//
// `defineConfig` now comes from vitest/config (not vite) so that the
// `test` block below type-checks. It is the same function shape - vitest
// extends vite's config with testing settings; the dev-server config
// above is untouched.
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
    // `vite dev` AND `vite preview` both honor this block - preview
    // inherits server.proxy (verified in the Task 24 production
    // check: /api/courses answered real JSON through the preview
    // server). This config changes nothing in course-enrollment-api. If the
    // app is ever deployed separately from the API, the same job
    // must be done by the host or a CORS header on the API.
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
  // Vitest settings (Task 15). `vite build` and the dev server
  // ignore this block entirely.
  test: {
    // Run tests inside jsdom: a fake browser implemented in JavaScript.
    // React can render into it and we can query the result, all from
    // the terminal - no real browser, no screen, no clicking needed.
    environment: 'jsdom',
    // Run before every test file: registers extra matchers
    // (toBeInTheDocument, ...) and unmounts React after each test.
    setupFiles: './src/test/setup.ts',
  },
})
