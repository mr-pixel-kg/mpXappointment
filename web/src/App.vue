<template>
  <div class="relative min-h-screen">
    <Toaster rich-colors />
    <router-view />
    <span
      class="absolute bottom-3 right-4 text-md text-gray-400 opacity-50 hover:opacity-100 transition-opacity"
    >
      {{ versionDisplay }}
    </span>
  </div>
</template>
<script setup lang="ts">
import { computed } from "vue";

import { Toaster } from "@/components/ui/sonner";

const appVersion = import.meta.env.VITE_APP_VERSION;

const versionDisplay = computed(() => {
  const versionRegex = /^\d+\.\d+\.\d+$/;
  return versionRegex.test(appVersion) ? `v${appVersion}` : appVersion;
});
</script>
