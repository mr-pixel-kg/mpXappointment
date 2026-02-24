<script setup lang="ts">
import { computed } from 'vue';

const versionDisplay = computed(() => {
  const version = import.meta.env.DASHBOARD_VERSION;
  const semverRegex = /^\d+\.\d+\.\d+/;
  return semverRegex.test(version) ? `v${version}` : version;
});
</script>

<template>
  <span class="text-md text-gray-500">
    {{ versionDisplay }}
  </span>
</template>
