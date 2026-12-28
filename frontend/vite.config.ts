import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { proxy: { '/api': 'http://127.0.0.1:8000' } },
  // Unit tests live next to the source; tests/ holds the Playwright specs.
  test: { include: ['src/**/*.test.{ts,tsx}'] },
});
