import { defineNuxtPlugin, useHead, useRuntimeConfig } from '#imports';

export default defineNuxtPlugin({
  name: 'booking:title-template',
  setup() {
    const siteName = useRuntimeConfig().public.siteName as string;
    useHead({
      titleTemplate: (title) => {
        if (!title || !siteName || title === siteName) return title || siteName || '';
        return `${title} | ${siteName}`;
      },
    });
  },
});
