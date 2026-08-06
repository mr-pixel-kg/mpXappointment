<script setup lang="ts">
import { computed } from 'vue';
import { storeToRefs } from 'pinia';
import { RouterView } from 'vue-router';
import { useAuthStore } from '@/stores/auth.store';
import { Toaster } from '@/components/ui/sonner';
import 'vue-sonner/style.css';
import VersionBadge from '@/components/VersionBadge.vue';
import AppUpdateNotifier from '@/components/AppUpdateNotifier.vue';
import { useI18n } from 'vue-i18n';
import { useTheme } from '@/composables/useTheme';

const { t } = useI18n();
const { isInitialized } = storeToRefs(useAuthStore());
const { colorMode } = useTheme();
const toasterTheme = computed(() => {
  const mode = colorMode.value;
  if (mode === 'auto') return 'system' as const;
  return mode as 'light' | 'dark';
});
</script>

<template>
  <div
    id="app"
    class="relative min-h-screen"
  >
    <div
      v-if="!isInitialized"
      class="flex min-h-screen items-center justify-center"
    >
      <div class="text-muted-foreground">
        {{ t('common.status.loading') }}
      </div>
    </div>

    <RouterView v-else />

    <Toaster
      rich-colors
      :theme="toasterTheme"
    />

    <AppUpdateNotifier />

    <VersionBadge class="absolute right-4 bottom-4 z-50" />
  </div>
</template>
