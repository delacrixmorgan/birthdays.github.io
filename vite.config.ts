import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig, loadEnv} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

export default defineConfig(({mode}) => {
  const env = loadEnv(mode, '.', '');
  return {
    base: '/birthdays.github.io/',
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        // Install a new service worker as soon as a new build is deployed.
        registerType: 'autoUpdate',
        includeAssets: ['icon.svg', 'apple-touch-icon-180x180.png'],
        manifest: {
          id: '/birthdays.github.io/',
          name: 'Birthdays — vCard to iCalendar Converter',
          short_name: 'Birthdays',
          description:
            "Convert your contacts' birthdays from a VCF vCard file into recurring iCalendar (.ics) events with automatic age calculation.",
          lang: 'en',
          start_url: '/birthdays.github.io/',
          scope: '/birthdays.github.io/',
          display: 'standalone',
          theme_color: '#f9faef',
          background_color: '#f9faef',
          categories: ['utilities', 'productivity'],
          icons: [
            {src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png'},
            {src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png'},
            {src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable'},
            {src: 'icon.svg', sizes: 'any', type: 'image/svg+xml'},
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,webmanifest}'],
          runtimeCaching: [
            {
              // Hero image, so the page looks right offline after the first visit.
              urlPattern: ({url}) => url.origin === 'https://images.unsplash.com',
              handler: 'CacheFirst',
              options: {
                cacheName: 'unsplash-images',
                expiration: {maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365},
                cacheableResponse: {statuses: [0, 200]},
              },
            },
          ],
        },
      }),
    ],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
    },
  };
});
