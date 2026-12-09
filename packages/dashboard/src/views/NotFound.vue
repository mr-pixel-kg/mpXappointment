<script setup lang="ts">
import { RouterLink } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { Button } from '@/components/ui/button';

const { t } = useI18n();
</script>

<template>
  <div class="flex min-h-screen flex-col items-center justify-center gap-2 p-6 text-center">
    <p class="text-muted-foreground text-sm font-medium tabular-nums">
      {{ t('errors.notFoundPage.code') }}
    </p>
    <h1 class="text-2xl font-semibold tracking-tight">
      {{ t('errors.notFoundPage.title') }}
    </h1>
    <Button
      class="mt-4"
      as-child
    >
      <RouterLink to="/">
        {{ t('errors.notFoundPage.backHome') }}
      </RouterLink>
    </Button>
  </div>
</template>
