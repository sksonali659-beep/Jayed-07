import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { SW_CACHE_PREFIX } from './src/version';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'prompt',
        manifestFilename: 'manifest.json',
        includeManifestIcons: false,
        workbox: {
          cacheId: SW_CACHE_PREFIX,
          cleanupOutdatedCaches: true,
          maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
          globPatterns: ['offline.html', 'assets/*.{js,css}'],
          globIgnores: ['**/*.zip', '**/*.txt', 'avatars/**', 'posters/**', 'assets/aistudio/**', 'manifest.json'],
          manifestTransforms: [
            (manifestEntries) => {
              const manifest = manifestEntries.filter(
                (entry) => entry.url !== 'manifest.json' && entry.url !== 'index.html'
              );
              return { manifest };
            },
          ],
          navigateFallback: null,
          runtimeCaching: [
            {
              urlPattern: ({ url }) =>
                url.pathname.startsWith('/api/') ||
                url.pathname.startsWith('/.well-known/') ||
                url.pathname.startsWith('/__/auth/') ||
                url.pathname.includes('/config/app') ||
                url.search.includes('config/app'),
              handler: 'NetworkOnly',
            },
            {
              urlPattern:
                /^https:\/\/(firestore\.googleapis\.com|.*\.firebaseio\.com|identitytoolkit\.googleapis\.com|securetoken\.googleapis\.com|accounts\.google\.com|apis\.google\.com|.*\.firebaseapp\.com\/__\/auth\/|generativelanguage\.googleapis\.com)\/.*/i,
              handler: 'NetworkOnly',
            },
            {
              urlPattern: ({ request, url }) =>
                (request.mode === 'navigate' ||
                  url.pathname === '/' ||
                  url.pathname === '/index.html') &&
                !url.pathname.startsWith('/api/') &&
                !url.pathname.startsWith('/.well-known/') &&
                !url.pathname.startsWith('/__/auth/'),
              handler: 'NetworkFirst',
              options: {
                cacheName: `${SW_CACHE_PREFIX}-main-page`,
                networkTimeoutSeconds: 5,
              },
            },
            {
              urlPattern: ({ url }) =>
                url.pathname === '/manifest.json' || url.pathname === '/manifest.webmanifest',
              handler: 'NetworkFirst',
              options: {
                cacheName: `${SW_CACHE_PREFIX}-manifest`,
                networkTimeoutSeconds: 5,
              },
            },
            {
              urlPattern: ({ url }) => url.pathname.startsWith('/assets/'),
              handler: 'CacheFirst',
              options: {
                cacheName: `${SW_CACHE_PREFIX}-static-assets`,
                expiration: {
                  maxEntries: 80,
                  maxAgeSeconds: 30 * 24 * 60 * 60,
                },
              },
            },
          ],
        },
        manifest: false,
        devOptions: {
          enabled: false,
        },
      }),
    ],
    resolve: {
      alias: {
        '@': path.resolve('.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
