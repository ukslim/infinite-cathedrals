import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import { review } from './tools/review';

/** Counts visits to the published site. Left out of the dev server, so that the tools never touch it. */
const goatcounter: Plugin = {
  name: 'goatcounter',
  apply: 'build',
  transformIndexHtml: () => [{ tag: 'script', attrs: { 'data-goatcounter': 'https://ukslim.goatcounter.com/count', async: true, src: '//gc.zgo.at/count.js' }, injectTo: 'head' }],
};

// `eisengrau` and `green-man` are links to other projects, where they exist: keep the watcher, the dependency scan and the tests out of them.
export default defineConfig({
  base: './', // works from any sub-path
  plugins: [goatcounter, review()], // /review is only there while the dev server runs, since it needs somewhere to write the answers
  build: { target: 'es2022', rollupOptions: { input: ['index.html', 'capital.html', 'stations.html'] } },
  optimizeDeps: { entries: ['index.html', 'capital.html', 'stations.html', 'review.html'] },
  server: { watch: { ignored: ['**/eisengrau/**', '**/green-man/**', '**/research/**', '**/review/**'] } },
  test: { include: ['test/**/*.test.ts'], testTimeout: 120000 }, // the checks build whole bays for many salts, and GitHub's machines are slow
});
