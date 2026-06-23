<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import { Globe } from 'lucide-vue-next';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import WeeklyScheduleEditor from './WeeklyScheduleEditor.vue';
import OverridesManager from './OverridesManager.vue';
import { useCalendarStore } from '@/stores/calendar.store';
import { useCalendarAvailabilityStore } from '@/stores/calendar-availability.store';

const { t } = useI18n();

defineProps<{
  disabled?: boolean;
}>();

const calendarStore = useCalendarStore();
const availabilityStore = useCalendarAvailabilityStore();

const timezone = computed(() => calendarStore.currentCalendar?.timezone ?? null);

onMounted(() => {
  availabilityStore.fetchSchedules();
  availabilityStore.fetchOverrides();
});
</script>

<template>
  <div class="space-y-4">
    <p
      v-if="timezone"
      class="text-muted-foreground flex items-center gap-1.5 text-sm"
    >
      <Globe class="h-3.5 w-3.5 shrink-0" />
      {{ t('calendars.settings.availability.timezoneHint', { timezone }) }}
    </p>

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
  </div>
</template>
