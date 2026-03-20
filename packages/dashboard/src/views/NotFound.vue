<script setup lang="ts">
import { RouterLink } from 'vue-router';
import { useI18n } from 'vue-i18n';

const { t } = useI18n();
</script>

<template>
  <div class="flex min-h-screen flex-col items-center justify-center">
    <h1 class="mb-4 text-6xl font-bold text-gray-300">
      {{ t('errors.notFoundPage.code') }}
    </h1>
    <p class="mb-8 text-xl text-gray-600">
      {{ t('errors.notFoundPage.title') }}
    </p>
    <RouterLink
      to="/"
      class="text-blue-500 hover:underline"
    >
      {{ t('errors.notFoundPage.backHome') }}
    </RouterLink>
  </div>
</template>
