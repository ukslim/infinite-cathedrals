import { defineConfig } from 'vitest/config';
import { review } from './tools/review';

// `eisengrau` and `green-man` are links to other projects: keep the watcher, the dependency scan and the tests out of them.
export default defineConfig({
  base: './',
  plugins: [review()], // /review is only there while the dev server runs, since it needs somewhere to write the answers
  build: { target: 'es2022', rollupOptions: { input: ['index.html', 'capital.html'] } },
  optimizeDeps: { entries: ['index.html', 'capital.html', 'review.html'] },
  server: { watch: { ignored: ['**/eisengrau/**', '**/green-man/**', '**/research/**', '**/review/**'] } },
  test: { include: ['test/**/*.test.ts'], testTimeout: 30000 }, // the checks build whole bays for many salts
});
