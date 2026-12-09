<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { Sun, Moon, Monitor } from 'lucide-vue-next';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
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

function handleSelect(value: string | number) {
  const theme = value as Theme;
  if (theme !== props.currentTheme && !props.isLoading) {
    emit('change', theme);
  }
}
</script>

<template>
  <Tabs
    :model-value="props.currentTheme"
    @update:model-value="handleSelect"
  >
    <TabsList :aria-label="t('settings.appearance.theme.title')">
      <TabsTrigger
        v-for="option in options"
        :key="option.value"
        :value="option.value"
        :disabled="props.isLoading"
        class="px-3"
      >
        <component :is="option.icon" />
        {{ t(option.labelKey) }}
      </TabsTrigger>
    </TabsList>
  </Tabs>
</template>
