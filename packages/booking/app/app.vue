<script setup lang="ts">
const { locale } = useI18n();

useHead({
  htmlAttrs: { lang: locale },
  templateParams: { separator: '|' },
  titleTemplate: '%s %separator %siteName',
  link: [{ rel: 'icon', type: 'image/x-icon', href: '/favicon.ico', key: 'favicon' }],
});
</script>

<template>
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
</template>
