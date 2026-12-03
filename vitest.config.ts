import { defineConfig } from 'vitest/config';

// Separate from vite.config.ts so tests never mount the dev API with the real .env.
export default defineConfig({
  esbuild: { jsx: 'automatic' },
  test: {
    environment: 'node',
    // Component tests render React into a simulated browser.
    environmentMatchGlobs: [['tests/ui/**', 'jsdom']],
    include: ['tests/**/*.test.ts', 'tests/**/*.test.tsx'],
    setupFiles: ['tests/ui/setup.ts'],
    testTimeout: 15000
  }
});
