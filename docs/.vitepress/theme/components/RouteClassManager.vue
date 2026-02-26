<script setup lang="ts">
import { watchEffect } from 'vue';
import { useRoute } from 'vitepress';

const route = useRoute();

watchEffect(() => {
  if (typeof document === 'undefined') return;
  const el = document.documentElement;
  el.classList.toggle('is-developer', route.path.startsWith('/developer'));
});
</script>

<template>
  <span class="RouteClassManager" />
</template>

<style scoped>
.RouteClassManager {
  display: none;
}
</style>
