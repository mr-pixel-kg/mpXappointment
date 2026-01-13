<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import { Plus } from 'lucide-vue-next';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/ui/page-header';
import { CalendarGrid, CreateCalendarDialog } from '@/components/calendars';
import { useCalendars } from '@/composables/useCalendars';
import type { CreateCalendarDto } from '@/types';

const { t } = useI18n();

const {
  calendars,
  calendarsMeta,
  calendarsQuery,
  calendarsSearchInput,
  calendarsLoading,
  createLoading,
  fetchCalendars,
  setCalendarsPage,
  setCalendarsPageSize,
  setCalendarsFilter,
  handleCreateCalendar,
} = useCalendars();

const showCreateDialog = ref(false);

onMounted(() => {
  fetchCalendars();
});

async function handleCreate(data: CreateCalendarDto) {
  const result = await handleCreateCalendar(data);
  if (result) {
    showCreateDialog.value = false;
  }
}
</script>

<template>
  <div class="space-y-6">
    <PageHeader :title="t('calendars.title')" :description="t('calendars.description')">
      <template #actions>
        <Button @click="showCreateDialog = true">
          <Plus class="mr-2 h-4 w-4" />
          {{ t('calendars.createButton') }}
        </Button>
      </template>
    </PageHeader>

    <CalendarGrid
      :calendars="calendars"
      :meta="calendarsMeta"
      :query="calendarsQuery"
      :is-loading="calendarsLoading"
      :search-value="calendarsSearchInput"
      @update:search-value="(v) => (calendarsSearchInput = v)"
      @page-change="setCalendarsPage"
      @page-size-change="setCalendarsPageSize"
      @filter-change="setCalendarsFilter"
    />

    <CreateCalendarDialog
      :open="showCreateDialog"
      :loading="createLoading"
      @update:open="(v) => (showCreateDialog = v)"
      @submit="handleCreate"
    />
  </div>
</template>
