<script setup lang="ts">
import { ref, watchEffect } from 'vue';
import { withBase } from 'vitepress';
import { useNavigation } from '../composables/useNavigation';

declare const __GIT_HASH__: string;
const gitHash = __GIT_HASH__;

const { isDev } = useNavigation();
const el = ref<HTMLElement | null>(null);

watchEffect(() => {
  const anchor = el.value?.closest<HTMLAnchorElement>('a.title');
  if (!anchor) return;
  anchor.href = isDev.value ? withBase('/developer/') : withBase('/');
  anchor.title = `Build: ${gitHash}`;

  const spans = anchor.querySelectorAll(':scope > span:not(.build-hash)');
  for (const span of spans) {
    if (span.closest('.logo')) continue;
    span.innerHTML = isDev.value ? 'Developer' : 'mpXappointment';
  }
});
</script>

<template>
  <span
    ref="el"
    class="build-hash"
  />
</template>

<style scoped>
.build-hash {
  display: none;
}
</style>
