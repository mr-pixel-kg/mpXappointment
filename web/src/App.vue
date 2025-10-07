<template>
  <Toaster rich-colors />
  <router-view />
  <span
    class="absolute bottom-3 right-4 text-md text-gray-400 opacity-50 hover:opacity-100 transition-opacity"
  >
    v{{ appVersion }}
  </span>
</template>
<script setup lang="ts">
import { Toaster } from "@/components/ui/sonner";

const appVersion = import.meta.env.VITE_APP_VERSION;
</script>
