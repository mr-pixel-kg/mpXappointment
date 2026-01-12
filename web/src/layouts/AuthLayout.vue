<script setup lang="ts">
import { RouterLink } from 'vue-router';
import { useI18n } from 'vue-i18n';

const { t } = useI18n();
</script>

<template>
  <div class="bg-background text-foreground grid min-h-svh lg:grid-cols-2">
    <div class="flex flex-col gap-4 p-6 md:p-10">
      <div class="flex justify-center md:justify-start">
        <RouterLink to="/" class="flex items-center gap-2 text-lg font-semibold md:text-2xl">
          {{ t('app.name') }}
        </RouterLink>
      </div>
      <div class="flex flex-1 items-center justify-center">
        <div class="w-full max-w-xs">
          <slot />
        </div>
      </div>
    </div>
    <div class="bg-muted relative hidden overflow-hidden lg:block">
      <div class="flex h-full items-center justify-center">
        <div class="text-muted-foreground text-center"></div>
      </div>
    </div>
  </div>
</template>
