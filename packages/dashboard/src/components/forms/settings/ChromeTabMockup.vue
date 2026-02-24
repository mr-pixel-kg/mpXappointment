<script setup lang="ts">
import { X } from 'lucide-vue-next';

const props = defineProps<{
  faviconUrl?: string | null;
  title?: string | null;
}>();

const FOOT = 10;
</script>

<template>
  <div
    aria-hidden="true"
    class="pointer-events-none w-[560px] shrink-0 select-none"
    :style="{ filter: 'drop-shadow(-6px -3px 16px rgba(0,0,0,0.08))' }"
  >
    <div class="overflow-hidden rounded-tl-xl" style="background: #dee1e6">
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
            class="active-tab relative mx-2.5 flex h-11 w-56 items-center gap-2.5 overflow-visible rounded-t-lg bg-white px-4"
          >
            <div
              class="flex size-5 shrink-0 items-center justify-center overflow-hidden rounded-sm transition-all"
              :style="{ background: faviconUrl ? 'transparent' : '#dadce0' }"
            >
              <img v-if="faviconUrl" :src="faviconUrl" alt="" class="size-5 object-contain" />
              <svg
                v-else
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#9aa0a6"
                stroke-width="3"
              >
                <circle cx="12" cy="12" r="10" />
              </svg>
            </div>

            <span
              class="flex-1 truncate text-sm leading-none font-normal text-[#1f1f1f]"
              style="font-family: -apple-system, BlinkMacSystemFont, system-ui, sans-serif"
            >
              {{ props.title || 'My Website' }}
            </span>

            <div class="flex size-[18px] shrink-0 items-center justify-center rounded-full">
              <X class="size-3 text-[#5f6368]" :stroke-width="1.5" />
            </div>
          </div>
        </div>
      </div>

      <div class="h-8 bg-white" />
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
    #ffffff v-bind('FOOT + "px"')
  );
}

.active-tab::after {
  right: v-bind('-FOOT + "px"');
  background: radial-gradient(
    circle at 100% 0,
    transparent v-bind('FOOT + "px"'),
    #ffffff v-bind('FOOT + "px"')
  );
}
</style>
