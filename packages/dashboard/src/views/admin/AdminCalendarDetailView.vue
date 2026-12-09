<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import type {
  CalendarResponseDto,
  CalendarFormResponseDto,
  OrganizationResponseDto,
} from '@/types';
import { calendarsApi } from '@/api/calendars.api';
import { organizationsApi } from '@/api/organizations.api';
import { useAdminBreadcrumbStore } from '@/stores/adminBreadcrumb.store';

import { buildReturnState, useBackTarget } from '@/composables/useReturnNavigation';
import { PageHeader } from '@/components/ui/page-header';
import { BackButton } from '@/components/ui/back-button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  CalendarInfoCard,
  CalendarMembersCard,
  CalendarFormsCard,
  CalendarActionsCard,
  EditCalendarDialog,
  DeleteCalendarDialog,
  AddCalendarMemberDialog,
  AttachFormDialog,
  EditCalendarFormDialog,
  DetachFormDialog,
} from '@/components/admin/calendars';
import { AuditTable } from '@/components/admin/audit';
import { RedirectsCard } from '@/components/admin/redirects';

const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const { backTarget } = useBackTarget(() => ({ name: 'admin-calendars' }));

const adminBreadcrumbStore = useAdminBreadcrumbStore();
const organizationId = route.params.organizationId as string;
const calendarId = route.params.calendarId as string;

const calendar = ref<CalendarResponseDto | null>(null);
const organization = ref<OrganizationResponseDto | null>(null);
const isLoading = ref(true);
const isUpdating = ref(false);

const showEditDialog = ref(false);
const showDeleteDialog = ref(false);
const showAddMemberDialog = ref(false);
const showAttachFormDialog = ref(false);
const showEditCalendarFormDialog = ref(false);
const showDetachFormDialog = ref(false);
const selectedCalendarForm = ref<CalendarFormResponseDto | null>(null);

const membersCardRef = ref<InstanceType<typeof CalendarMembersCard> | null>(null);
const formsCardRef = ref<InstanceType<typeof CalendarFormsCard> | null>(null);

async function fetchData() {
  isLoading.value = true;
  try {
    const [calendarData, orgData] = await Promise.all([
      calendarsApi.findOne(organizationId, calendarId),
      organizationsApi.findOne(organizationId),
    ]);
    calendar.value = calendarData;
    organization.value = orgData;
    adminBreadcrumbStore.setLabel(calendarId, calendarData.name);
  } catch {
    toast.error(t('errors.generic'));
    await router.push({ name: 'admin-calendars' });
  } finally {
    isLoading.value = false;
  }
}

async function handleDeleteCalendar() {
  isUpdating.value = true;
  try {
    await calendarsApi.delete(organizationId, calendarId);
    toast.success(t('admin.calendars.delete.success'));
    await router.push({ name: 'admin-calendars' });
  } catch {
    toast.error(t('admin.calendars.delete.error'));
  } finally {
    isUpdating.value = false;
    showDeleteDialog.value = false;
  }
}

function handleCalendarUpdated() {
  fetchData();
}

function handleMemberAdded() {
  membersCardRef.value?.fetchMembers();
}

function handleOpenEditCalendarForm(calendarForm: CalendarFormResponseDto) {
  selectedCalendarForm.value = calendarForm;
  showEditCalendarFormDialog.value = true;
}

function handleOpenDetachForm(calendarForm: CalendarFormResponseDto) {
  selectedCalendarForm.value = calendarForm;
  showDetachFormDialog.value = true;
}

function handleFormsChanged() {
  formsCardRef.value?.fetchCalendarForms();
}

const organizationName = computed(() => organization.value?.name || organizationId);

onMounted(fetchData);
</script>

<template>
  <div class="space-y-6">
    <div class="flex items-center gap-4">
      <BackButton :to="backTarget" />
      <PageHeader
        :title="
          isLoading ? t('common.status.loading') : calendar?.name || t('admin.calendars.title')
        "
        :description="t('admin.calendars.detail.description')"
      />
    </div>

    <div
      v-if="isLoading"
      class="space-y-6"
    >
      <div class="grid gap-6 md:grid-cols-2">
        <Skeleton class="h-64 w-full" />
        <Skeleton class="h-64 w-full" />
      </div>
      <Skeleton class="h-48 w-full" />
    </div>

    <template v-else-if="calendar">
      <CalendarInfoCard
        :calendar="calendar"
        :organization-id="organizationId"
        :organization-name="organizationName"
        @open-edit="showEditDialog = true"
        @updated="handleCalendarUpdated"
      />

      <CalendarMembersCard
        ref="membersCardRef"
        :organization-id="organizationId"
        :calendar-id="calendarId"
        @open-add-member="showAddMemberDialog = true"
      />

      <CalendarFormsCard
        ref="formsCardRef"
        :organization-id="organizationId"
        :calendar-id="calendarId"
        :org-slug="organization!.slug"
        :calendar-slug="calendar.slug"
        @open-attach-form="showAttachFormDialog = true"
        @open-edit-form="handleOpenEditCalendarForm"
        @open-detach-form="handleOpenDetachForm"
      />

      <RedirectsCard
        :key="`${organization!.slug}/${calendar.slug}`"
        :organization-id="organizationId"
        :organization-slug="organization!.slug"
        :calendar="{ id: calendarId, slug: calendar.slug }"
      />

      <AuditTable
        :calendar-id="calendarId"
        :title="t('admin.audit.title')"
        :description="t('admin.audit.description')"
        :default-page-size="10"
        :show-export="false"
        :show-calendar-filter="false"
        :show-organization-filter="false"
        :show-form-filter="false"
        :show-resource-type-filter="false"
        @row-click="
          (log) =>
            router.push({
              name: 'admin-audit-detail',
              params: { auditLogId: log.id },
              state: buildReturnState(route),
            })
        "
      />

      <CalendarActionsCard
        :calendar="calendar"
        :is-updating="isUpdating"
        @open-delete="showDeleteDialog = true"
      />
    </template>

    <EditCalendarDialog
      v-model:open="showEditDialog"
      :calendar="calendar"
      :organization-id="organizationId"
      @updated="handleCalendarUpdated"
    />

    <DeleteCalendarDialog
      v-model:open="showDeleteDialog"
      :calendar="calendar"
      :is-updating="isUpdating"
      @confirm="handleDeleteCalendar"
      @cancel="showDeleteDialog = false"
    />

    <AddCalendarMemberDialog
      v-model:open="showAddMemberDialog"
      :organization-id="organizationId"
      :calendar-id="calendarId"
      @added="handleMemberAdded"
    />

    <AttachFormDialog
      v-model:open="showAttachFormDialog"
      :organization-id="organizationId"
      :calendar-id="calendarId"
      @attached="handleFormsChanged"
    />

    <EditCalendarFormDialog
      v-model:open="showEditCalendarFormDialog"
      :organization-id="organizationId"
      :calendar-id="calendarId"
      :calendar-form="selectedCalendarForm"
      @updated="handleFormsChanged"
    />

    <DetachFormDialog
      v-model:open="showDetachFormDialog"
      :organization-id="organizationId"
      :calendar-id="calendarId"
      :calendar-form="selectedCalendarForm"
      @detached="handleFormsChanged"
    />
  </div>
</template>
