import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      injectRegister: false,
      registerType: "autoUpdate",
      includeAssets: ["icon.svg"],
      manifest: {
        name: "Catholic Bible",
        short_name: "Bible",
        description: "A private, offline-first Catholic Bible reader.",
        theme_color: "#f6f2e9",
        background_color: "#f6f2e9",
        display: "standalone",
        start_url: "/",
        icons: [
          {
            src: "/icon.svg",
            sizes: "any",
            type: "image/svg+xml",
            purpose: "any maskable"
          }
        ]
      },
      workbox: {
        maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
        globPatterns: ["**/*.{js,css,html,svg,webmanifest,json}"],
        runtimeCaching: [
          {
            urlPattern:
              /^https:\/\/cpbjr\.github\.io\/catholic-readings-api\/readings\/\d{4}\/\d{2}-\d{2}\.json$/,
            handler: "NetworkFirst",
            options: {
              cacheName: "usccb-reading-references",
              networkTimeoutSeconds: 3,
              expiration: {
                maxEntries: 400,
                maxAgeSeconds: 60 * 60 * 24 * 365
              }
            }
          }
        ]
      }
    })
  ],
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test-setup.ts"]
  }
});
