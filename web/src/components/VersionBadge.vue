<script setup lang="ts">
import { computed } from 'vue';

const versionDisplay = computed(() => {
  const version = import.meta.env.WEB_VERSION;
  const semverRegex = /^\d+\.\d+\.\d+/;
  return semverRegex.test(version) ? `v${version}` : version;
});
</script>

<template>
  <span class="version-badge">
    {{ versionDisplay }}
  </span>
</template>

<style scoped>
.version-badge {
  position: fixed;
  bottom: 1rem;
  right: 1rem;
  font-size: 1rem;
  color: oklch(0.6 0 0);
  opacity: 0.4;
  transition: opacity 0.2s ease;
  z-index: 50;
  user-select: none;
}

.version-badge:hover {
  opacity: 1;
}
</style>
