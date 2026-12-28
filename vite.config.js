import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom', 'react-router-dom'],
          'firebase-core': ['firebase/app'],
          'firebase-auth': ['firebase/auth'],
          'firebase-firestore': ['firebase/firestore'],
        },
      },
    },
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',       // nouvelle version activée au rechargement suivant
      manifest: false,                  // public/manifest.json existe déjà
      includeAssets: ['icon-192.png', 'icon-512.png', 'manifest.json', 'art/*.png', 'art/*.svg'],
      workbox: {
        // ne jamais intercepter les helpers d'auth Firebase
        navigateFallbackDenylist: [/^\/__/],
        runtimeCaching: [
          {
            // drapeaux : cache-first, quasi immuables
            urlPattern: /^https:\/\/flagcdn\.com\//,
            handler: 'CacheFirst',
            options: {
              cacheName: 'flags',
              expiration: { maxEntries: 80, maxAgeSeconds: 60 * 60 * 24 * 365 },
            },
          },
        ],
      },
    }),
  ],
})
