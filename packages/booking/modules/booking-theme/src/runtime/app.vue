<script setup lang="ts">
import { useI18n, useHead } from '#imports';

const { locale } = useI18n();
useHead({ htmlAttrs: { lang: locale } });
</script>

<template>
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
</template>
