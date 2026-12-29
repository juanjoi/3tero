// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  // The old address of the Filamentos tab (it was Materiales until 2026-12-29), for saved bookmarks.
  routeRules: { '/materials': { redirect: '/filaments' } },
  compatibilityDate: '2026-11-01',
  devtools: { enabled: true },
  modules: ['@vite-pwa/nuxt'],
  css: ['~/assets/css/main.css'],

  // Components are referenced by file name only (no folder prefix)
  components: [{ path: '~/components', pathPrefix: false }],

  experimental: {
    viewTransition: true,
  },

  app: {
    head: {
      htmlAttrs: { lang: 'es' },
      title: '3tero',
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
        { name: 'theme-color', content: '#2563EB' },
      ],
      link: [{ rel: 'icon', href: '/favicon.ico' }],
    },
  },

  // Every value can be overridden at runtime with NUXT_<SNAKE_CASE> env vars (see .env.example)
  runtimeConfig: {
    databaseUrl: '',
    dataDir: './.data',
    migrationsDir: './server/db/migrations',
    /** €/kg of PLA and PETG until they are saved in Ajustes */
    defaultFilamentPricePerKg: 20,
    /** Self-hosted LibreTranslate URL to translate imported texts to Spanish (ADR 0008). Empty: no translate button */
    translateUrl: '',
    limits: {
      maxModelMb: 250,
      warnModelMb: 50,
      maxImageMb: 15,
      maxFilesPerProject: 20,
      maxImagesPerProject: 30,
      storageQuotaGb: 20,
    },
    public: {
      /** Printer the family owns: imports preselect profiles sliced for it (MakerWorld names, e.g. "A1 mini") */
      printerModel: 'A1 mini',
    },
  },

  pwa: {
    registerType: 'autoUpdate',
    manifest: {
      name: '3tero',
      short_name: '3tero',
      description: 'Proyectos de impresión 3D',
      lang: 'es',
      theme_color: '#2563EB',
      background_color: '#F3F5F9',
      display: 'standalone',
      start_url: '/',
      icons: [
        { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
        { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
        { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
        { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
      // Android: "Share" a MakerWorld link from Chrome / the MakerWorld app straight into 3tero
      share_target: {
        action: '/import',
        method: 'GET',
        params: { title: 'title', text: 'text', url: 'url' },
      },
    },
    generateSW: {
      navigateFallback: '/',
      globPatterns: ['**/*.{js,css,html,png,svg,ico,woff2}'],
    },
    devOptions: { enabled: false },
  },
})
