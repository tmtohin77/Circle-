import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'apple-touch-icon.png', 'masked-icon.svg'],
      // 👇 এই অংশটুকু লোকালহোস্টে PWA চালানোর জন্য জরুরি
      devOptions: {
        enabled: true
      },
      manifest: {
        name: 'Circle',
        short_name: 'Circle',
        description: 'Connect with your friends and share your moments.',
        theme_color: '#0f172a', // Dark Blue (Slate-900)
        background_color: '#0f172a', // Splash screen-এর জন্য ডার্ক ব্লু
        display: 'standalone',
        scope: '/',
        start_url: '/',
        orientation: 'portrait',
        icons: [
          {
            src: 'pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png'
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable'
          }
        ]
      }
    })
  ],
});
