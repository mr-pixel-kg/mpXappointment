<script setup lang="ts">
import { computed, useRuntimeConfig } from '#imports';

const version = computed(() => {
  const v = useRuntimeConfig().public.appVersion as string;
  return /^\d+\.\d+\.\d+/.test(v) ? `v${v}` : v;
});
</script>

<template>
  <span class="text-muted-foreground text-xs">{{ version }}</span>
</template>
