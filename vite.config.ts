import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: "autoUpdate",
      // New deploys take over open tabs immediately instead of on the next visit.
      includeAssets: ["icon.svg", "favicon.svg", "favicon.ico", "favicon-32.png", "apple-touch-icon.png"],
      workbox: {
        skipWaiting: true,
        clientsClaim: true,
        cleanupOutdatedCaches: true,
        navigateFallback: "/index.html",
        navigateFallbackDenylist: [/^\/api\//, /\.[a-z0-9]+$/i],
        globPatterns: ["**/*.{js,css,html,svg,png,ico,webmanifest}"],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        runtimeCaching: [
          { urlPattern: /^https:\/\/[abc]\.tile\.openstreetmap\.org\//, handler: "CacheFirst",
            options: { cacheName: "map-tiles", expiration: { maxEntries: 400, maxAgeSeconds: 30 * 24 * 3600 } } },
          { urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\//, handler: "StaleWhileRevalidate", options: { cacheName: "fonts" } },
        ],
      },
      manifest: {
        name: "Mandi Mitra",
        short_name: "Mandi Mitra",
        description: "Right mandi. Right price. In your language.",
        theme_color: "#58cc02",
        background_color: "#ffffff",
        display: "standalone",
        display_override: ["standalone", "minimal-ui"],
        start_url: "/",
        id: "/",
        scope: "/",
        orientation: "portrait",
        lang: "mr",
        categories: ["business", "productivity"],
        icons: [
          { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
          { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
          { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
          { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
        ],
        shortcuts: [
          { name: "Ask Mandi Mitra", short_name: "Ask", url: "/voice", icons: [{ src: "/icon-192.png", sizes: "192x192" }] },
          { name: "Best mandi", short_name: "Mandis", url: "/sell", icons: [{ src: "/icon-192.png", sizes: "192x192" }] },
          { name: "Group lots", short_name: "Lots", url: "/lots", icons: [{ src: "/icon-192.png", sizes: "192x192" }] },
        ],
      },
    }),
  ],
  // Pre-bundle heavy deps at startup so dev never re-optimizes + force-reloads mid-navigation.
  optimizeDeps: {
    include: [
      "@cloudflare/kumo",
      "@phosphor-icons/react",
      "@elevenlabs/react",
      "leaflet",
      "react-leaflet",
      "convex/react",
      "react-router-dom",
      "i18next",
      "react-i18next",
    ],
  },
});
