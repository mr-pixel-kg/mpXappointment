<script setup lang="ts">
import { ref, onMounted, watch } from "vue";
import { useRoute } from "vue-router";

import CalendarService, { Calendar } from "@/services/calendar.service";
import { useAuthStore } from "@/stores/auth.store.ts";
import CalendarsHeader from "@/components/modules/calendar/listing/CalendarsHeader.vue";
import CalendarsFilters from "@/components/modules/calendar/listing/CalendarsFilters.vue";
import CalendarsList from "@/components/modules/calendar/listing/CalendarsList.vue";
import CreateCalendarDialog from "@/components/modules/calendar/listing/CreateCalendarDialog.vue";

const route = useRoute();
const authStore = useAuthStore();

const calendars = ref<Calendar[]>([]);
const loading = ref(true);
const showCreateDialog = ref(false);

const searchQuery = ref("");
const ownershipFilter = ref("all");
const activeFilter = ref("all");
const visibilityFilter = ref("all");

async function loadCalendars() {
  loading.value = true;
  try {
    const paginatedCalendars = await CalendarService.list(
      route.params.orgId as string,
    );
    calendars.value = paginatedCalendars.data;
  } finally {
    loading.value = false;
  }
}

function clearFilters() {
  searchQuery.value = "";
  ownershipFilter.value = "all";
  activeFilter.value = "all";
  visibilityFilter.value = "all";
}

function handleCreateCalendar() {
  showCreateDialog.value = true;
}

async function handleCalendarCreated() {
  showCreateDialog.value = false;
  await loadCalendars();
}
watch(
  () => route.params.orgId as string,
  async (newOrgId: string, oldOrgId: string) => {
    if (newOrgId !== oldOrgId) {
      await loadCalendars();
    }
  },
);
onMounted(loadCalendars);
</script>

<template>
  <div class="max-w-6xl mx-auto p-6">
    <CalendarsHeader
      :calendars="calendars"
      :auth-store="authStore"
      @create-calendar="handleCreateCalendar"
    />

    <CalendarsFilters
      v-model:search-query="searchQuery"
      v-model:ownership-filter="ownershipFilter"
      v-model:active-filter="activeFilter"
      v-model:visibility-filter="visibilityFilter"
      @clear-filters="clearFilters"
    />

    <CalendarsList
      :calendars="calendars"
      :loading="loading"
      :search-query="searchQuery"
      :ownership-filter="ownershipFilter"
      :active-filter="activeFilter"
      :visibility-filter="visibilityFilter"
      :auth-store="authStore"
      @clear-filters="clearFilters"
    />

    <CreateCalendarDialog
      v-model:open="showCreateDialog"
      :org-id="route.params.orgId as string"
      @calendar-created="handleCalendarCreated"
    />
  </div>
</template>
