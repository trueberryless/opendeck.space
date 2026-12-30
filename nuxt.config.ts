import { execFileSync } from 'node:child_process'

const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "base-uri 'self'",
  "connect-src 'self' blob: https: wss://*.bsky.network",
  "font-src 'self' data:",
  "form-action 'self' https:",
  "frame-ancestors 'none'",
  "img-src 'self' data: blob: https:",
  "media-src 'self' data: blob: https:",
  "object-src 'none'",
  "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  'upgrade-insecure-requests',
].join('; ')

function buildCommit(): string {
  if (process.env.COMMIT_REF) return process.env.COMMIT_REF
  try {
    return execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim()
  } catch {
    return ''
  }
}

const CLIENT_RENDERED = { ssr: false }

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },

  ssr: true,

  devServer: { host: '127.0.0.1' },

  modules: ['@nuxt/ui', '@vueuse/nuxt', '@vite-pwa/nuxt'],

  css: ['~/assets/css/main.css'],

  ui: { fonts: false },

  icon: {
    clientBundle: { scan: { globInclude: ['app/**/*.{vue,ts}'] } },
    customCollections: [{ prefix: 'opendeck', dir: './app/assets/icons' }],
  },

  routeRules: {
    '/app-shell': { ...CLIENT_RENDERED, prerender: true },
    '/**': {
      headers: process.env.NODE_ENV === 'production' ? { 'content-security-policy': CONTENT_SECURITY_POLICY } : {},
    },
  },

  runtimeConfig: { public: { commit: buildCommit() } },

  experimental: { checkOutdatedBuildInterval: false },

  colorMode: {
    preference: 'system',
    fallback: 'dark',
    storageKey: 'opendeck-color-mode',
  },

  app: {
    head: {
      title: 'OpenDeck',
      htmlAttrs: { lang: 'en' },
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
        {
          name: 'description',
          content: 'Learn languages with spaced-repetition flashcards you own.',
        },
        { name: 'theme-color', content: '#000000' },
        { name: 'mobile-web-app-capable', content: 'yes' },
        { name: 'apple-mobile-web-app-capable', content: 'yes' },
        { name: 'apple-mobile-web-app-title', content: 'OpenDeck' },
        { name: 'apple-mobile-web-app-status-bar-style', content: 'black-translucent' },
        { property: 'og:type', content: 'website' },
        { property: 'og:site_name', content: 'OpenDeck' },
        { property: 'og:title', content: 'OpenDeck' },
        {
          property: 'og:description',
          content: 'Learn languages with spaced-repetition flashcards you own.',
        },
        { property: 'og:image', content: 'https://opendeck.space/og.png' },
        { property: 'og:image:width', content: '1200' },
        { property: 'og:image:height', content: '630' },
        { property: 'og:image:alt', content: 'OpenDeck: Learn languages with flashcards you keep.' },
        { name: 'twitter:card', content: 'summary_large_image' },
        { name: 'twitter:image', content: 'https://opendeck.space/og.png' },
      ],
      link: [{ rel: 'apple-touch-icon', href: '/pwa-192x192.png' }],
    },
  },

  pwa: {
    registerType: 'prompt',
    injectRegister: false,
    client: { registerPlugin: false },
    manifest: {
      id: '/',
      name: 'OpenDeck',
      short_name: 'OpenDeck',
      description: 'Spaced-repetition language flashcards on ATproto.',
      theme_color: '#000000',
      background_color: '#000000',
      display: 'standalone',
      start_url: '/',
      scope: '/',
      categories: ['education', 'productivity'],
      icons: [
        { src: '/opendeck.svg', sizes: 'any', type: 'image/svg+xml' },
        { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
        { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png' },
        { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        { src: '/pwa-monochrome-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'monochrome' },
      ],
    },
    workbox: {
      navigateFallback: null,
      globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
      runtimeCaching: [
        {
          urlPattern: ({ request, url }) =>
            request.mode === 'navigate' && !/^\/(?:api|\.netlify)\/|^\/oauth-client-metadata\.json$/.test(url.pathname),
          handler: async ({ request }) => {
            const shell = () => caches.match('/app-shell', { ignoreSearch: true })
            const reloading =
              (request as Request & { isReloadNavigation?: boolean }).isReloadNavigation === true ||
              request.cache === 'no-cache' ||
              request.cache === 'reload'
            if (reloading) {
              const network = fetch(request)
              const timeout = new Promise<undefined>((resolve) => setTimeout(resolve, 4000))
              const response = await Promise.race([network, timeout]).catch(() => undefined)
              if (response && response.status < 500) return response
              return (await shell()) ?? network
            }
            return (await shell()) ?? fetch(request)
          },
        },
        {
          urlPattern: /\/api\/_nuxt_icon\//,
          handler: 'StaleWhileRevalidate',
          options: { cacheName: 'opendeck-icons', expiration: { maxEntries: 100 } },
        },
        {
          urlPattern: /^https:\/\/cdn\.bsky\.app\/img\/avatar/,
          handler: 'CacheFirst',
          options: {
            cacheName: 'opendeck-avatars',
            expiration: { maxEntries: 200, maxAgeSeconds: 30 * 24 * 60 * 60 },
            cacheableResponse: { statuses: [0, 200] },
          },
        },
      ],
      clientsClaim: true,
      importScripts: ['/sw-push.js'],
      sourcemap: false,
    },
    devOptions: {
      enabled: false,
      type: 'module',
    },
  },
})
