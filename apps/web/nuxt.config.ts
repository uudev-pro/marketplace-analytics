export default defineNuxtConfig({
  modules: ['@nuxt/ui', '@pinia/nuxt', '@vueuse/nuxt', '@nuxt/eslint'],

  app: {
    head: {
      htmlAttrs: { lang: 'ru' },
      titleTemplate: '%s | Аналитика продаж',
      meta: [{ name: 'viewport', content: 'width=device-width, initial-scale=1' }],
    },
  },
  css: ['~/assets/css/main.css'],

  runtimeConfig: {
    // Overridden by NUXT_API_URL at runtime.
    apiUrl: 'http://localhost:3001',
  },

  routeRules: {
    '/**': { headers: { 'X-Robots-Tag': 'noindex, nofollow' } },
  },
  compatibilityDate: '2026-12-01',
  telemetry: false,

  eslint: {
    config: { stylistic: { semi: true, braceStyle: '1tbs', arrowParens: true } },
  },

  fonts: {
    defaults: { weights: ['400 700'], subsets: ['cyrillic', 'latin'] },
  },
});
