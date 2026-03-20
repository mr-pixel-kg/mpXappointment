<script setup lang="ts">
import { cn } from '@/lib/utils';

interface Props {
  title: string;
  description?: string;
  class?: string;
}

const props = defineProps<Props>();
</script>

<template>
  <div :class="cn('flex items-center justify-between', props.class)">
    <div>
      <h1 class="text-3xl font-bold tracking-tight">
        {{ title }}
      </h1>
      <p
        v-if="description"
        class="text-muted-foreground mt-1"
      >
        {{ description }}
      </p>
    </div>
    <div
      v-if="$slots.actions"
      class="flex items-center gap-2"
    >
      <slot name="actions" />
    </div>
  </div>
</template>
