<script setup lang="ts">
import { computed } from 'vue';
import { useColorMode } from '@vueuse/core';
import { X } from 'lucide-vue-next';

const props = defineProps<{
  faviconUrl?: string | null;
  title?: string | null;
}>();

const FOOT = 10;

const colorMode = useColorMode({ storageKey: 'app-theme' });
const isDark = computed(() => colorMode.value === 'dark');
const tabBg = computed(() => (isDark.value ? '#35363a' : '#ffffff'));
</script>

<template>
  <div
    aria-hidden="true"
    class="pointer-events-none w-[560px] shrink-0 select-none"
    :style="{ filter: 'drop-shadow(-6px -3px 16px rgba(0,0,0,0.08))' }"
  >
    <div class="overflow-hidden rounded-tl-xl bg-[#dee1e6] dark:bg-[#292b2e]">
      <div class="flex items-end pt-1.5">
        <div class="flex shrink-0 items-center gap-2.5 pb-4 pl-4">
          <div
            v-for="color in ['#ff5f57', '#febc2e', '#28c840']"
            :key="color"
            class="size-3.5 rounded-full"
            :style="{
              background: color,
              boxShadow: 'inset 0 0 0 0.5px rgba(0,0,0,0.12)',
            }"
          />
        </div>

        <div class="relative ml-2 overflow-visible">
          <div
            class="active-tab relative mx-2.5 flex h-11 w-56 items-center gap-2.5 overflow-visible rounded-t-lg bg-white px-4 dark:bg-[#35363a]"
          >
            <div
              class="flex size-5 shrink-0 items-center justify-center overflow-hidden rounded-sm bg-[#dadce0] transition-all dark:bg-[#3c4043]"
              :style="faviconUrl ? { background: 'transparent' } : {}"
            >
              <img v-if="faviconUrl" :src="faviconUrl" alt="" class="size-5 object-contain" />
              <svg
                v-else
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                class="stroke-[#9aa0a6] dark:stroke-[#8a8e92]"
                stroke-width="3"
              >
                <circle cx="12" cy="12" r="10" />
              </svg>
            </div>

            <span
              class="flex-1 truncate text-sm leading-none font-normal text-[#1f1f1f] dark:text-[#e8eaed]"
              style="font-family: -apple-system, BlinkMacSystemFont, system-ui, sans-serif"
            >
              {{ props.title || 'My Website' }}
            </span>

            <div class="flex size-[18px] shrink-0 items-center justify-center rounded-full">
              <X class="size-3 text-[#5f6368] dark:text-[#9aa0a6]" :stroke-width="1.5" />
            </div>
          </div>
        </div>
      </div>

      <div class="h-8 bg-white dark:bg-[#35363a]" />
    </div>
  </div>
</template>

<style scoped>
.active-tab::before,
.active-tab::after {
  content: '';
  position: absolute;
  bottom: 0;
  width: v-bind('FOOT + "px"');
  height: v-bind('FOOT + "px"');
}

.active-tab::before {
  left: v-bind('-FOOT + "px"');
  background: radial-gradient(
    circle at 0 0,
    transparent v-bind('FOOT + "px"'),
    v-bind(tabBg) v-bind('FOOT + "px"')
  );
}

.active-tab::after {
  right: v-bind('-FOOT + "px"');
  background: radial-gradient(
    circle at 100% 0,
    transparent v-bind('FOOT + "px"'),
    v-bind(tabBg) v-bind('FOOT + "px"')
  );
}
</style>
