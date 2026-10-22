import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { BRAND } from './src/brand.js';

const sand = '#EFE6D6';

export default defineConfig({
  build: { chunkSizeWarningLimit: 900 }, // three.js r167 er ~700 kB; det er greit
  define: { __BUILD__: JSON.stringify(String(Date.now())) }, // skiller lagrede katalogbilder (ui/thumbs.js) fra en eldre versjon
  plugins: [
    VitePWA({
      registerType: 'autoUpdate', // ny versjon tas i bruk ved neste åpning, uten å spørre
      manifest: {
        name: BRAND.name,
        short_name: BRAND.name,
        description: BRAND.tagline + ' Draw your room, add furniture with real measurements and walk around in 3D.',
        lang: 'en',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'any',
        background_color: sand,
        theme_color: sand,
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webp,ico,json}'],
        globIgnores: ['models/**', 'textures/**'], // lastes når de trengs, og lagres da (under)
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        navigateFallbackDenylist: [/^\/api\//], // delte rom hentes fra serveren (worker/index.js), ikke fra appen
        // Google-fontene lagres første gang, så skriften er der også uten nett
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.origin === self.location.origin && /^\/(models|textures)\//.test(url.pathname),
            handler: 'CacheFirst',
            options: { cacheName: 'settle-assets', expiration: { maxEntries: 300 } },
          },
          {
            urlPattern: ({ url }) => url.origin === 'https://fonts.googleapis.com',
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'google-fonts-css' },
          },
          {
            urlPattern: ({ url }) => url.origin === 'https://fonts.gstatic.com',
            handler: 'CacheFirst',
            options: { cacheName: 'google-fonts', expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 }, cacheableResponse: { statuses: [0, 200] } },
          },
        ],
      },
    }),
  ],
});
