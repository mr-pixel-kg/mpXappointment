<script setup lang="ts">
import { computed } from 'vue';
import { Badge } from '@/components/ui/badge';
import type { Role } from '@/types';

type Size = 'sm' | 'default';

const props = withDefaults(
  defineProps<{
    role: Role;
    size?: Size;
  }>(),
  {
    size: 'sm',
  },
);

const sizeClasses: Record<Size, string> = {
  sm: 'text-[10px] px-1.5 py-0',
  default: '',
};

const roleConfig: Record<Role, { label: string; class: string }> = {
  admin: { label: 'Admin', class: 'bg-red-500/10 text-red-600 border-red-500/50' },
  user: { label: 'User', class: 'bg-gray-500/10 text-gray-600 border-gray-500/50' },
};

const config = computed(() => roleConfig[props.role] ?? roleConfig.user);
const classes = computed(() => [config.value.class, sizeClasses[props.size]]);
</script>

<template>
  <Badge variant="outline" :class="classes">
    {{ config.label }}
  </Badge>
</template>
