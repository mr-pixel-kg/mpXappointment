<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import WeeklyScheduleEditor from './WeeklyScheduleEditor.vue';
import OverridesManager from './OverridesManager.vue';

const { t } = useI18n();

defineProps<{
  disabled?: boolean;
}>();
</script>

<template>
  <Tabs
    default-value="weekly"
    class="w-full"
  >
    <TabsList class="grid w-full grid-cols-2">
      <TabsTrigger value="weekly">
        {{ t('calendars.settings.availability.tabs.weekly') }}
      </TabsTrigger>
      <TabsTrigger value="overrides">
        {{ t('calendars.settings.availability.tabs.overrides') }}
      </TabsTrigger>
    </TabsList>

    <TabsContent
      value="weekly"
      class="mt-6"
    >
      <WeeklyScheduleEditor :disabled="disabled" />
    </TabsContent>

    <TabsContent
      value="overrides"
      class="mt-6"
    >
      <OverridesManager :disabled="disabled" />
    </TabsContent>
  </Tabs>
</template>
