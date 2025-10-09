<script setup lang="ts">
import { computed } from "vue";
import { Calendar as CalendarIcon } from "lucide-vue-next";

import CalendarCard from "./CalendarCard.vue";

import type { Calendar } from "@/services/calendar.service";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

interface Props {
  calendars: Calendar[];
  loading: boolean;
  searchQuery: string;
  ownershipFilter: string;
  activeFilter: string;
  visibilityFilter: string;
  authStore: any;
}

const props = defineProps<Props>();
const emit = defineEmits<{
  clearFilters: [];
}>();

const filteredCalendars = computed(() => {
  let filtered = props.calendars;
  const query = props.searchQuery.toLowerCase();

  if (query) {
    filtered = filtered.filter((c) => {
      const creatorName = getFullName(c.createdBy?.membership?.user) || "";
      const creatorEmail = c.createdBy?.membership?.user?.email || "";
      const nameMatch = c.name?.toLowerCase().includes(query);

      const creatorMatch =
        creatorName.toLowerCase().includes(query) ||
        creatorEmail.toLowerCase().includes(query);

      const tagsMatch = c.tags?.some((tag: string) =>
        tag.toLowerCase().includes(query),
      );

      return nameMatch || tagsMatch || creatorMatch;
    });
  }
  if (props.ownershipFilter !== "all") {
    const isOwned = (c: Calendar) =>
      c.createdBy?.membership?.user?.id === props.authStore.user?.id;
    filtered = filtered.filter((c) =>
      props.ownershipFilter === "mine" ? isOwned(c) : !isOwned(c),
    );
  }

  if (props.activeFilter !== "all") {
    const shouldBeActive = props.activeFilter === "active";
    filtered = filtered.filter((c) => c.isActive === shouldBeActive);
  }

  if (props.visibilityFilter !== "all") {
    filtered = filtered.filter((c) =>
      props.visibilityFilter === "public" ? c.isPublic : !c.isPublic,
    );
  }

  return filtered;
});

const hasActiveFilters = computed(
  () =>
    props.searchQuery ||
    props.ownershipFilter !== "all" ||
    props.activeFilter !== "all" ||
    props.visibilityFilter !== "all",
);

const isEmptyState = computed(
  () => !props.loading && filteredCalendars.value.length === 0,
);

function getFullName(user?: { firstName?: string; lastName?: string } | null) {
  if (!user) return "";
  return `${user.firstName || ""} ${user.lastName || ""}`.trim();
}
</script>

<template>
  <div
    v-if="loading"
    class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
    aria-label="Loading calendars"
  >
    <Skeleton v-for="n in 12" :key="n" class="h-48 rounded-lg" />
  </div>

  <div v-else-if="isEmptyState" class="text-center py-12">
    <CalendarIcon class="h-12 w-12 mx-auto text-muted-foreground mb-4" />
    <h2 class="text-lg font-semibold mb-2">No calendars found</h2>
    <p class="text-muted-foreground mb-4">
      {{
        hasActiveFilters
          ? "Try adjusting your search criteria"
          : "You don't have any calendars yet"
      }}
    </p>
    <Button
      v-if="hasActiveFilters"
      variant="outline"
      @click="emit('clearFilters')"
    >
      Clear Filters
    </Button>
  </div>

  <main v-else>
    <div
      class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
    >
      <CalendarCard
        v-for="calendar in filteredCalendars"
        :key="calendar.id"
        :calendar="calendar"
        :auth-store="authStore"
      />
    </div>
  </main>
</template>
