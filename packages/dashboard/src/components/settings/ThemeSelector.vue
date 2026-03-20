<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { Sun, Moon, Monitor, Loader2 } from 'lucide-vue-next';
import type { Theme } from '@/types';

const props = defineProps<{
  currentTheme: Theme;
  isLoading?: boolean;
}>();

const emit = defineEmits<{
  change: [theme: Theme];
}>();

const { t } = useI18n();

const options = [
  { value: 'light' as Theme, icon: Sun, labelKey: 'settings.appearance.theme.light' },
  { value: 'dark' as Theme, icon: Moon, labelKey: 'settings.appearance.theme.dark' },
  { value: 'system' as Theme, icon: Monitor, labelKey: 'settings.appearance.theme.system' },
];

function handleSelect(theme: Theme) {
  if (theme !== props.currentTheme && !props.isLoading) {
    emit('change', theme);
  }
}
</script>

<template>
  <div class="grid grid-cols-3 gap-3">
    <button
      v-for="option in options"
      :key="option.value"
      type="button"
      :disabled="props.isLoading"
      :class="[
        'flex flex-col items-center gap-2 rounded-lg border-2 p-4 transition-all',
        'hover:bg-accent/50 focus-visible:ring-ring focus-visible:ring-2 focus-visible:outline-none',
        'disabled:pointer-events-none disabled:opacity-50',
        props.currentTheme === option.value
          ? 'border-primary bg-accent'
          : 'bg-muted/50 border-transparent',
      ]"
      @click="handleSelect(option.value)"
    >
      <Loader2
        v-if="props.isLoading && props.currentTheme === option.value"
        class="text-muted-foreground h-6 w-6 animate-spin"
      />
      <component
        :is="option.icon"
        v-else
        class="h-6 w-6"
      />
      <span class="text-sm font-medium">{{ t(option.labelKey) }}</span>
    </button>
  </div>
</template>
