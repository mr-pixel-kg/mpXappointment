<script setup lang="ts">
import type { HTMLAttributes } from 'vue';
import { computed } from 'vue';
import { cn } from '@/lib/utils';
import Avatar from './Avatar.vue';
import AvatarFallback from './AvatarFallback.vue';
import AvatarImage from './AvatarImage.vue';

export interface AvatarGroupItem {
  id: string;
  fallback: string;
  imageUrl?: string | null;
  color?: string | null;
  title?: string;
}

const props = withDefaults(
  defineProps<{
    items: AvatarGroupItem[];
    max?: number;
    class?: HTMLAttributes['class'];
    avatarClass?: HTMLAttributes['class'];
  }>(),
  {
    max: 4,
    class: undefined,
    avatarClass: undefined,
  },
);

const displayedItems = computed(() => props.items.slice(0, props.max));
const remainingCount = computed(() => Math.max(0, props.items.length - props.max));
const reversedItems = computed(() => [...displayedItems.value].reverse());
</script>

<template>
  <div
    data-slot="avatar-group"
    :class="
      cn(
        '*:data-[slot=avatar]:border-card flex flex-row-reverse -space-x-2 space-x-reverse',
        props.class,
      )
    "
  >
    <Avatar
      v-if="remainingCount > 0"
      :class="cn('h-7 w-7 rounded-full', avatarClass)"
    >
      <AvatarFallback class="bg-muted text-xs">
        +{{ remainingCount }}
      </AvatarFallback>
    </Avatar>
    <Avatar
      v-for="item in reversedItems"
      :key="item.id"
      :class="cn('h-7 w-7 rounded-full', avatarClass)"
      :title="item.title"
    >
      <AvatarImage :src="item.imageUrl ?? ''" />
      <AvatarFallback
        class="text-xs"
        :class="item.color ? 'text-white' : ''"
        :style="item.color ? { backgroundColor: item.color } : undefined"
      >
        {{ item.fallback }}
      </AvatarFallback>
    </Avatar>
  </div>
</template>
