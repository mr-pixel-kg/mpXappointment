// https://nuxt.com/docs/api/configuration/nuxt-config
import { config } from 'dotenv';
import { resolve } from 'path';
import tailwindcss from '@tailwindcss/vite';

config({ path: resolve(__dirname, './.env') });

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  devServer: {
    port: 3001,
  },
  css: ['~/assets/css/tailwind.css'],
  vite: {
    plugins: [
      // @ts-expect-error vite type mismatch with nuxt - https://github.com/tailwindlabs/tailwindcss/discussions/19655
      tailwindcss(),
    ],
  },
  runtimeConfig: {
    apiBaseUrl: process.env.BOOKING_API_URL || 'http://localhost:3000',
    public: {
      apiBaseUrl: process.env.BOOKING_PUBLIC_API_URL || 'http://localhost:3000',
      siteUrl: process.env.BOOKING_SITE_URL || 'http://localhost:3001',
    },
  },
  modules: [
    '@nuxt/eslint',
    '@nuxt/fonts',
    '@nuxt/icon',
    '@nuxt/image',
    '@nuxtjs/device',
    '@nuxtjs/i18n',
    '@nuxtjs/seo',
    'shadcn-nuxt',
  ],
  shadcn: {
    prefix: '',
    componentDir: '@/components/ui',
  },
  i18n: {
    locales: [
      { code: 'en', file: 'en.json', name: 'English' },
      { code: 'de', file: 'de.json', name: 'Deutsch' },
    ],
    defaultLocale: 'de',
    strategy: 'no_prefix',
    detectBrowserLanguage: {
      useCookie: true,
      cookieKey: 'i18n_locale',
      fallbackLocale: 'de',
    },
  },
  site: {
    url: process.env.BOOKING_SITE_URL || 'http://localhost:3001',
    name: 'mpXappointment',
    description: 'Online appointment booking',
  },
  robots: {
    disallow: ['/confirm/', '/cancel/'],
  },
  ogImage: {
    enabled: true,
    defaults: {
      component: 'Booking',
      width: 1200,
      height: 630,
    },
  },
});
