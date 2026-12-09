<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import type { Component } from 'vue';
import type { RouteLocationRaw } from 'vue-router';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

export interface SettingsNavItem {
  label: string;
  to: RouteLocationRaw;
  icon?: Component;
}

const props = defineProps<{
  items: SettingsNavItem[];
  ariaLabel?: string;
}>();

const route = useRoute();
const router = useRouter();
const scroller = ref<HTMLElement | null>(null);

const activeValue = computed(() => {
  let best = -1;
  let bestLength = -1;
  props.items.forEach((item, index) => {
    const path = router.resolve(item.to).path;
    const matches = route.path === path || route.path.startsWith(`${path}/`);
    if (matches && path.length > bestLength) {
      best = index;
      bestLength = path.length;
    }
  });
  return best === -1 ? undefined : String(best);
});

watch(
  [activeValue, scroller],
  async () => {
    await nextTick();
    scroller.value
      ?.querySelector<HTMLElement>('[data-state="active"]')
      ?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  },
  { immediate: true },
);
</script>

<template>
  <Tabs
    :model-value="activeValue"
    activation-mode="manual"
  >
    <div
      ref="scroller"
      class="-mx-1 overflow-x-auto px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      <TabsList
        class="w-full min-w-max"
        :aria-label="ariaLabel"
      >
        <RouterLink
          v-for="(item, index) in items"
          :key="item.label"
          v-slot="{ href, navigate }"
          :to="item.to"
          custom
        >
          <TabsTrigger
            :value="String(index)"
            class="px-3"
            as-child
          >
            <a
              :href="href"
              :aria-current="activeValue === String(index) ? 'page' : undefined"
              @click="navigate"
            >
              <component
                :is="item.icon"
                v-if="item.icon"
                aria-hidden="true"
              />
              {{ item.label }}
            </a>
          </TabsTrigger>
        </RouterLink>
      </TabsList>
    </div>
  </Tabs>
</template>
