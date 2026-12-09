<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { storeToRefs } from 'pinia';
import { Plus, Users } from 'lucide-vue-next';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/ui/page-header';
import { CalendarGrid, CreateCalendarDialog } from '@/components/calendars';
import {
  CreateGroupBookingLinkDialog,
  GroupBookingLinksSection,
} from '@/components/group-booking-links';
import { useCalendars } from '@/composables/useCalendars';
import { useGroupBookingLinks } from '@/composables/useGroupBookingLinks';
import { useOrganizationStore } from '@/stores/organization.store';
import { buildReturnState } from '@/composables/useReturnNavigation';
import type {
  CreateCalendarDto,
  CalendarResponseDto,
  CreateGroupBookingLinkDto,
  GroupBookingLinkResponseDto,
} from '@/types';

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

const {
  links: groupLinks,
  saveLoading: groupLinkSaveLoading,
  handleCreate: handleCreateGroupLink,
  handleUpdate: handleUpdateGroupLink,
  handleDelete: handleDeleteGroupLink,
  urlFor: groupLinkUrlFor,
  copyLink: copyGroupLink,
} = useGroupBookingLinks();

const showCreateDialog = ref(false);
const showGroupLinkDialog = ref(false);
const editingGroupLink = ref<GroupBookingLinkResponseDto | null>(null);
const createdGroupLink = ref<GroupBookingLinkResponseDto | null>(null);
const deletingGroupLinkId = ref<string | null>(null);

const createdGroupLinkUrl = computed(() =>
  createdGroupLink.value ? groupLinkUrlFor(createdGroupLink.value) : null,
);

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

function openCreateGroupLink() {
  editingGroupLink.value = null;
  createdGroupLink.value = null;
  showGroupLinkDialog.value = true;
}

function openEditGroupLink(link: GroupBookingLinkResponseDto) {
  editingGroupLink.value = link;
  createdGroupLink.value = null;
  showGroupLinkDialog.value = true;
}

async function handleGroupLinkSubmit(data: CreateGroupBookingLinkDto) {
  if (editingGroupLink.value) {
    const updated = await handleUpdateGroupLink(editingGroupLink.value.id, data);
    if (updated) showGroupLinkDialog.value = false;
    return;
  }
  const created = await handleCreateGroupLink(data);
  if (created) createdGroupLink.value = created;
}

async function handleGroupLinkDelete(link: GroupBookingLinkResponseDto) {
  deletingGroupLinkId.value = link.id;
  try {
    await handleDeleteGroupLink(link.id);
  } finally {
    deletingGroupLinkId.value = null;
  }
}
</script>

<template>
  <div class="space-y-6">
    <PageHeader :title="t('calendars.title')">
      <template #actions>
        <Button @click="openCreateGroupLink">
          <Users class="mr-2 h-4 w-4" />
          {{ t('groupBookingLinks.createButton') }}
        </Button>
        <Button @click="showCreateDialog = true">
          <Plus class="mr-2 h-4 w-4" />
          {{ t('calendars.createButton') }}
        </Button>
      </template>
    </PageHeader>

    <GroupBookingLinksSection
      :links="groupLinks"
      :deleting-id="deletingGroupLinkId"
      @copy="copyGroupLink"
      @edit="openEditGroupLink"
      @delete="handleGroupLinkDelete"
    />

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

    <CreateGroupBookingLinkDialog
      :open="showGroupLinkDialog"
      :link="editingGroupLink"
      :loading="groupLinkSaveLoading"
      :created-link="createdGroupLink"
      :created-url="createdGroupLinkUrl"
      @update:open="(v) => (showGroupLinkDialog = v)"
      @submit="handleGroupLinkSubmit"
      @copy="copyGroupLink"
    />
  </div>
</template>
