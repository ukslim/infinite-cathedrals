import { defineConfig } from 'vitest/config';

// `eisengrau` and `green-man` are links to other projects: keep the watcher, the dependency scan and the tests out of them.
export default defineConfig({
  base: './',
  build: { target: 'es2022', rollupOptions: { input: ['index.html', 'capital.html'] } },
  optimizeDeps: { entries: ['index.html', 'capital.html'] },
  server: { watch: { ignored: ['**/eisengrau/**', '**/green-man/**', '**/research/**'] } },
  test: { include: ['test/**/*.test.ts'] },
});
