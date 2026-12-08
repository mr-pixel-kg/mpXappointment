<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { storeToRefs } from 'pinia';
import { useI18n } from 'vue-i18n';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { CalendarFormsManager } from '@/components/calendars/settings';
import { AttachFormDialog } from '@/components/calendars/settings';
import { EditCalendarFormDialog } from '@/components/calendars/settings';
import { useCalendarSettings } from '@/composables/useCalendarSettings';
import { useCalendarPermissions } from '@/composables/useCalendarPermissions';
import { useOrganizationStore } from '@/stores/organization.store';
import type { AttachFormDto, CalendarFormResponseDto, UpdateCalendarFormDto } from '@/types';

const { t } = useI18n();

const { canManageForms } = useCalendarPermissions();
const organizationStore = useOrganizationStore();
const { currentOrganizationId } = storeToRefs(organizationStore);
const {
  calendarForms,
  calendarFormsMeta,
  calendarFormsSearchInput,
  currentUserRole,
  currentCalendarId,
  calendarFormsLoading,
  attachFormLoading,
  updateCalendarFormLoading,
  currentOrganizationSlug,
  currentCalendar,
  policyCurrentValues,
  fetchCalendarForms,
  setCalendarFormsPage,
  setCalendarFormsPageSize,
  handleAttachForm,
  handleUpdateCalendarForm,
  handleDetachForm,
} = useCalendarSettings();

const attachFormDialogOpen = ref(false);
const editFormDialogOpen = ref(false);
const selectedCalendarForm = ref<CalendarFormResponseDto | null>(null);

onMounted(() => {
  fetchCalendarForms();
});

function openAttachFormDialog() {
  attachFormDialogOpen.value = true;
}

function openEditFormDialog(calendarForm: CalendarFormResponseDto) {
  selectedCalendarForm.value = calendarForm;
  editFormDialogOpen.value = true;
}

async function onAttachForm(data: AttachFormDto) {
  const success = await handleAttachForm(data);
  if (success) {
    attachFormDialogOpen.value = false;
  }
}

async function onEditForm(calendarFormId: string, data: UpdateCalendarFormDto) {
  const success = await handleUpdateCalendarForm(calendarFormId, data);
  if (success) {
    editFormDialogOpen.value = false;
    selectedCalendarForm.value = null;
  }
}

async function onToggleActive(calendarFormId: string, isActive: boolean) {
  await handleUpdateCalendarForm(calendarFormId, { isActive });
}

async function onTogglePromoted(calendarFormId: string, isPromoted: boolean) {
  await handleUpdateCalendarForm(calendarFormId, { isPromoted });
}

async function onDetachForm(calendarFormId: string) {
  await handleDetachForm(calendarFormId);
}
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle>{{ t('calendars.settings.formsManager.title') }}</CardTitle>
      <CardDescription>
        {{ t('calendars.settings.formsManager.description') }}
      </CardDescription>
    </CardHeader>
    <CardContent>
      <CalendarFormsManager
        :forms="calendarForms"
        :meta="calendarFormsMeta"
        :current-user-role="currentUserRole"
        :is-loading="calendarFormsLoading"
        :search-value="calendarFormsSearchInput"
        :org-slug="currentOrganizationSlug ?? ''"
        :calendar-slug="currentCalendar?.slug ?? ''"
        :can-manage="canManageForms"
        :organization-id="currentOrganizationId ?? undefined"
        :calendar-id="currentCalendarId ?? undefined"
        @update:search-value="(v) => (calendarFormsSearchInput = v)"
        @page-change="setCalendarFormsPage"
        @page-size-change="setCalendarFormsPageSize"
        @edit-form="openEditFormDialog"
        @toggle-active="onToggleActive"
        @toggle-promoted="onTogglePromoted"
        @detach-form="onDetachForm"
        @attach-form="openAttachFormDialog"
      />
    </CardContent>
  </Card>

  <AttachFormDialog
    v-model:open="attachFormDialogOpen"
    :is-loading="attachFormLoading"
    :current-user-role="currentUserRole"
    :attached-forms="calendarForms"
    :calendar-defaults="policyCurrentValues"
    @submit="onAttachForm"
  />

  <EditCalendarFormDialog
    v-model:open="editFormDialogOpen"
    :calendar-form="selectedCalendarForm"
    :calendar-defaults="policyCurrentValues"
    :is-loading="updateCalendarFormLoading"
    @submit="onEditForm"
  />
</template>
