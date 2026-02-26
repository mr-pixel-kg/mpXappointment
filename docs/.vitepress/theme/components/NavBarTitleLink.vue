<script setup lang="ts">
import { ref, watchEffect } from 'vue';
import { withBase } from 'vitepress';
import { useNavigation } from '../composables/useNavigation';

const { isDev } = useNavigation();
const el = ref<HTMLElement | null>(null);

watchEffect(() => {
  const anchor = el.value?.closest('a');
  if (!anchor) return;
  anchor.href = isDev.value ? withBase('/developer/') : withBase('/');
});
</script>

<template>
  <span ref="el" class="NavBarTitleLink" />
</template>

<style scoped>
.NavBarTitleLink {
  display: none;
}
</style>
