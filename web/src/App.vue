<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { RouterView } from 'vue-router';
import { useAuthStore } from '@/stores/auth.store';
import { Toaster } from '@/components/ui/sonner';
import 'vue-sonner/style.css';
import VersionBadge from '@/components/VersionBadge.vue';
import { useI18n } from 'vue-i18n';
const { t } = useI18n();

const { isInitialized } = storeToRefs(useAuthStore());
</script>

<template>
  <div id="app" class="relative min-h-screen">
    <div v-if="!isInitialized" class="flex min-h-screen items-center justify-center">
      <div class="text-gray-500">
        {{ t('common.status.loading') }}
      </div>
    </div>

    <RouterView v-else />

    <Toaster rich-colors />

    <VersionBadge class="absolute right-4 bottom-4 z-50" />
  </div>
</template>
