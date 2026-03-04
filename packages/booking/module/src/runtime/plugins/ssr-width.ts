import { defineNuxtPlugin } from '#imports';
import { provideSSRWidth } from '@vueuse/core';

export default defineNuxtPlugin({
  name: 'booking:ssr-width',
  enforce: 'pre',
  setup(nuxtApp) {
    provideSSRWidth(1024, nuxtApp.vueApp);
  },
});
