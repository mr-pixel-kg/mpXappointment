export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: process.env.NODE_ENV !== 'production' },
  devServer: { port: 3001 },
  modules: ['@mr-pixel-kg/booking-core', '@mr-pixel-kg/booking-theme', '@nuxt/eslint'],
  bookingCore: {
    serverApiUrl: process.env.BOOKING_API_URL,
    publicApiUrl: process.env.BOOKING_PUBLIC_API_URL,
    siteUrl: process.env.BOOKING_SITE_URL,
    siteName: 'mpXappointment',
    siteDescription: 'Online appointment booking',
    fallbackLocale: 'de',
  },
});
