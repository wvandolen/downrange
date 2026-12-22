import { defineConfig } from 'vite';
export default defineConfig({
  base: './',
  build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 2000, sourcemap: false, modulePreload: { polyfill: false } },
  server: { port: 5199 },
  plugins: [{ name: 'plain-tags', transformIndexHtml: { order: 'post', handler: html => html.replace(/ crossorigin/g, '') } }],
});
