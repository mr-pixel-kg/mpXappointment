<script setup lang="ts">
import { ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { storeToRefs } from 'pinia';
import { Plus } from 'lucide-vue-next';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/ui/page-header';
import { CalendarGrid, CreateCalendarDialog } from '@/components/calendars';
import { useCalendars } from '@/composables/useCalendars';
import { useOrganizationStore } from '@/stores/organization.store';
import { buildReturnState } from '@/composables/useReturnNavigation';
import type { CreateCalendarDto, CalendarResponseDto } from '@/types';

const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const organizationStore = useOrganizationStore();
const { currentOrganizationSlug } = storeToRefs(organizationStore);

const {
  calendars,
  calendarsMeta,
  calendarsSearchInput,
  calendarsLoading,
  createLoading,
  setCalendarsPage,
  setCalendarsPageSize,
  setCalendarsFilter,
  handleCreateCalendar,
} = useCalendars();

const showCreateDialog = ref(false);

async function handleCreate(data: CreateCalendarDto) {
  const result = await handleCreateCalendar(data);
  if (result) {
    showCreateDialog.value = false;
  }
}

function handleCalendarClick(calendar: CalendarResponseDto) {
  if (!currentOrganizationSlug.value) return;
  router.push({
    name: 'calendar-settings-general',
    params: {
      orgSlug: currentOrganizationSlug.value,
      calendarSlug: calendar.slug,
    },
    state: buildReturnState(route),
  });
}
</script>

<template>
  <div class="space-y-6">
    <PageHeader :title="t('calendars.title')">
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
      :is-loading="calendarsLoading"
      :search-value="calendarsSearchInput"
      @update:search-value="(v) => (calendarsSearchInput = v)"
      @page-change="setCalendarsPage"
      @page-size-change="setCalendarsPageSize"
      @filter-change="setCalendarsFilter"
      @calendar-click="handleCalendarClick"
    >
      <template #empty-action>
        <Button @click="showCreateDialog = true">
          <Plus />
          {{ t('calendars.createButton') }}
        </Button>
      </template>
    </CalendarGrid>

    <CreateCalendarDialog
      :open="showCreateDialog"
      :loading="createLoading"
      @update:open="(v) => (showCreateDialog = v)"
      @submit="handleCreate"
    />
  </div>
</template>
