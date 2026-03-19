<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useEmbedMessaging } from '#imports';

const embedRoot = ref<HTMLElement | null>(null);
const { postToParent, onParentMessage, observeResize, applyTheme } = useEmbedMessaging();

onParentMessage('init', (payload: unknown) => {
  const data = payload as { theme?: Record<string, unknown> };
  if (data?.theme) {
    applyTheme(data.theme as Parameters<typeof applyTheme>[0]);
  }
});

onParentMessage('theme-update', (payload: unknown) => {
  const data = payload as { theme?: Record<string, unknown> };
  if (data?.theme) {
    applyTheme(data.theme as Parameters<typeof applyTheme>[0]);
  }
});

onMounted(() => {
  if (embedRoot.value) {
    observeResize(embedRoot.value);
    postToParent('ready');
  }
});
</script>

<template>
  <div ref="embedRoot" class="text-foreground bg-transparent">
    <slot />
  </div>
</template>
