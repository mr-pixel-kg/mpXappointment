<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { Badge } from '@/components/ui/badge';
import type { Role } from '@/types';

const { t } = useI18n();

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

const roleConfig: Record<Role, { labelKey: string; class: string }> = {
  admin: {
    labelKey: 'roles.admin',
    class: 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/50',
  },
  user: {
    labelKey: 'roles.user',
    class: 'bg-gray-500/10 text-gray-600 dark:text-gray-400 border-gray-500/50',
  },
};

const config = computed(() => roleConfig[props.role] ?? roleConfig.user);
const classes = computed(() => [config.value.class, sizeClasses[props.size]]);
</script>

<template>
  <Badge
    variant="outline"
    :class="classes"
  >
    {{ t(config.labelKey) }}
  </Badge>
</template>
