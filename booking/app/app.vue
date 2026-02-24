<script setup lang="ts">
useHead({
  htmlAttrs: { lang: 'de' },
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
