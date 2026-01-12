<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/stores/auth.store';

const { t } = useI18n();
const authStore = useAuthStore();
</script>

<template>
  <div class="space-y-6">
    <div>
      <h1 class="text-3xl font-bold tracking-tight">{{ t('dashboard.title') }}</h1>
      <p class="text-muted-foreground">
        {{ t('dashboard.welcome', { name: authStore.user?.firstName ?? '' }) }}
      </p>
    </div>

    <div class="grid auto-rows-min gap-4 md:grid-cols-3">
      <div class="bg-muted/50 flex aspect-video items-center justify-center rounded-xl">
        <span class="text-muted-foreground">{{ t('dashboard.statsCard1') }}</span>
      </div>
      <div class="bg-muted/50 flex aspect-video items-center justify-center rounded-xl">
        <span class="text-muted-foreground">{{ t('dashboard.statsCard2') }}</span>
      </div>
      <div class="bg-muted/50 flex aspect-video items-center justify-center rounded-xl">
        <span class="text-muted-foreground">{{ t('dashboard.statsCard3') }}</span>
      </div>
    </div>

    <div class="bg-muted/50 flex min-h-[50vh] flex-1 items-center justify-center rounded-xl">
      <span class="text-muted-foreground">{{ t('dashboard.mainContent') }}</span>
    </div>
  </div>
</template>
