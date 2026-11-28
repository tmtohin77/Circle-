import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      // ✅ আপনার public ফোল্ডারে যে ফাইলগুলো আছে শুধু সেগুলো এখানে দিন
      includeAssets: ['favicon.png', 'logo.png'], 
      devOptions: {
        enabled: true
      },
      manifest: {
        name: 'Circle',
        short_name: 'Circle',
        description: 'Connect with your friends and share your moments.',
        theme_color: '#0f172a', 
        background_color: '#0f172a', 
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
            src: 'maskable-512x512.png', // ✅ এখানে আপনার নতুন maskable আইকনটি দিন
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable' // ✅ 'any' বাদ দিয়ে শুধু 'maskable' রাখুন
          }
        ]
      }
    })
  ],
});
