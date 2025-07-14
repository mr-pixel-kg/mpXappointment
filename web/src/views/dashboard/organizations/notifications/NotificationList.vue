<template>
  <div class="space-y-4">
    <div v-if="loading" class="p-8 text-center">
      <div
        class="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"
      ></div>
      <p class="mt-2 text-sm text-muted-foreground">Loading notifications...</p>
    </div>

    <div v-else-if="!notifications.length" class="p-8 text-center">
      <Bell class="h-8 w-8 text-muted-foreground mx-auto mb-2" />
      <p class="text-sm text-muted-foreground">No notifications found</p>
    </div>

    <div v-else class="rounded-lg border overflow-hidden">
      <div
        v-for="(notification, index) in notifications"
        :key="notification.id"
        :class="
          index < notifications.length - 1 ? 'border-b border-gray-200' : ''
        "
      >
        <NotificationItem
          :notification="notification"
          @mark-read="$emit('mark-read', notification.id)"
          @delete="$emit('delete', notification.id)"
        />
      </div>
    </div>
    <div
      v-if="pagination.totalPages > 1"
      class="flex items-center justify-between"
    >
      <p class="text-sm text-muted-foreground">
        Showing
        {{ startItem }} to {{ endItem }} of {{ pagination.totalItems }} results
      </p>
      <div class="flex items-center space-x-2">
        <Button
          :disabled="pagination.currentPage <= 1"
          variant="outline"
          size="sm"
          @click="$emit('page-change', pagination.currentPage - 1)"
        >
          <ChevronLeft class="h-4 w-4" />
          Previous
        </Button>
        <span class="text-sm">
          Page {{ pagination.currentPage }} of {{ pagination.totalPages }}
        </span>
        <Button
          :disabled="pagination.currentPage >= pagination.totalPages"
          variant="outline"
          size="sm"
          @click="$emit('page-change', pagination.currentPage + 1)"
        >
          Next
          <ChevronRight class="h-4 w-4" />
        </Button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Bell, ChevronLeft, ChevronRight } from "lucide-vue-next";
import { computed } from "vue";

import NotificationItem from "./NotificationItem.vue";

import { Button } from "@/components/ui/button";
import type {
  Notification,
  PaginatedResponse,
} from "@/services/notification.service";

const props = defineProps<{
  notifications: Notification[];
  loading: boolean;
  pagination: PaginatedResponse<Notification>["meta"];
}>();

defineEmits<{
  (e: "mark-read", id: string): void;
  (e: "delete", id: string): void;
  (e: "page-change", page: number): void;
}>();

const startItem = computed(() =>
  props.pagination.totalItems === 0
    ? 0
    : (props.pagination.currentPage - 1) * props.pagination.itemsPerPage + 1,
);

const endItem = computed(() =>
  Math.min(
    props.pagination.currentPage * props.pagination.itemsPerPage,
    props.pagination.totalItems,
  ),
);
</script>
