<script setup lang="ts">
import { computed } from 'vue';
import { storeToRefs } from 'pinia';
import { RouterView } from 'vue-router';
import { useAuthStore } from '@/stores/auth.store';
import { Toaster } from '@/components/ui/sonner';
import 'vue-sonner/style.css';
import VersionBadge from '@/components/VersionBadge.vue';
import AppUpdateNotifier from '@/components/AppUpdateNotifier.vue';
import ImpersonationBanner from '@/components/ImpersonationBanner.vue';
import { useI18n } from 'vue-i18n';
import { useTheme } from '@/composables/useTheme';
import { WifiOff, RefreshCw } from 'lucide-vue-next';
import { Button } from '@/components/ui/button';

const { t } = useI18n();
const authStore = useAuthStore();
const { isInitialized, connection } = storeToRefs(authStore);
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
    class="relative min-h-screen pt-(--impersonation-bar-height)"
  >
    <ImpersonationBanner />

    <div
      v-if="!isInitialized && connection === 'reconnecting'"
      class="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center"
      role="status"
      aria-live="polite"
    >
      <WifiOff class="text-muted-foreground h-10 w-10" />
      <div class="space-y-1">
        <h1 class="text-lg font-semibold">
          {{ t('common.connection.title') }}
        </h1>
        <p class="text-muted-foreground text-sm">
          {{ t('common.connection.description') }}
        </p>
      </div>
      <Button
        variant="outline"
        @click="authStore.retryNow()"
      >
        <RefreshCw class="mr-2 h-4 w-4" />
        {{ t('common.connection.retry') }}
      </Button>
    </div>

    <div
      v-else-if="!isInitialized"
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
