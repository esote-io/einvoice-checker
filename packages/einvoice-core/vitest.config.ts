import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // The vendored fontoxpath bundle is ~1 MB of plain ESM; let Node load it directly
    // instead of running it through Vite's transform, which stalls on it.
    server: { deps: { external: [/vendor\/fontoxpath\//] } },
    testTimeout: 60_000,
  },
});
