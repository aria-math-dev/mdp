import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// connect-src 'self' is the privacy promise in code: the browser itself refuses
// to send health data to any other server.
const CSP = [
  "default-src 'self'", "script-src 'self' 'wasm-unsafe-eval'", "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:", "font-src 'self' data:", "worker-src 'self' blob:",
  "connect-src 'self' blob: data:", "object-src 'none'", "base-uri 'none'", "form-action 'none'",
].join('; ');

export default defineConfig(({ mode }) => {
  const page = mode === 'page'; // hosted demo page: no service worker, no OCR files
  return {
    base: './',
    publicDir: page ? false : 'public',
    build: { outDir: page ? 'dist-page' : 'dist', chunkSizeWarningLimit: 1500 },
    plugins: [
      react(),
      !page && {
        name: 'csp', apply: 'build' as const,
        transformIndexHtml: () => [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP }, injectTo: 'head-prepend' as const }, { tag: 'meta', attrs: { name: 'referrer', content: 'no-referrer' }, injectTo: 'head-prepend' as const }],
      },
      !page && {
        name: 'fonts-first', apply: 'build' as const,
        transformIndexHtml: { order: 'post' as const, handler: (_: string, { bundle }: { bundle?: object }) => Object.keys(bundle ?? {}).filter(f => /(anek-latin-latin-wght|lora-latin-700-italic).*\.woff2$/.test(f))
          .map(f => ({ tag: 'link', attrs: { rel: 'preload', as: 'font', type: 'font/woff2', crossorigin: true, href: `./${f}` }, injectTo: 'head' as const })) },
      },
      !page && VitePWA({
        registerType: 'autoUpdate',
        workbox: { importScripts: ['refresh.js'], globIgnores: ['refresh.js', 'share.jpg'], globPatterns: ['**/*.{js,mjs,css,html,svg,png,woff2,gz}'], maximumFileSizeToCacheInBytes: 20e6 },
        manifest: {
          name: 'Vitalis', short_name: 'Vitalis', description: 'Simple records, serious privacy',
          theme_color: '#141213', background_color: '#141213', display: 'standalone', start_url: './',
          icons: [
            { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
            { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
          ],
        },
      }),
    ],
    test: { include: ['tests/**/*.test.ts'] },
  };
});
