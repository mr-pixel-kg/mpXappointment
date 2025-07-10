<template>
  <Drawer
    :open="openInternal"
    size="full"
    placement="bottom"
    @open-change="openInternal = $event"
  >
    <DrawerContent class="p-4">
      <DrawerHeader class="p-0 py-5">
        <DrawerTitle class="text-lg">{{ event?.title || "" }}</DrawerTitle>
        <DrawerDescription>
          {{ event?.description || "No description" }}</DrawerDescription
        >
      </DrawerHeader>

      <div v-if="event" class="space-y-4">
        <div class="flex items-center gap-2">
          <div
            class="w-3 h-3 rounded-full"
            :style="`background-color: ${getStatusColor(event.status)}`"
          ></div>
          <span class="text-sm font-medium">Status:</span>
          <Badge :variant="getStatusVariant(event.status)" class="text-xs">
            {{ event.status || "Unknown" }}
          </Badge>
        </div>

        <Separator />

        <div class="space-y-2 text-sm text-gray-700">
          <div class="flex items-center gap-2">
            <Clock class="w-5 h-5 text-gray-500" />
            <span class="font-medium">Start:</span>
            <span>{{ formatDateTime(event.start) }}</span>
          </div>
          <div class="flex items-center gap-2">
            <Clock class="w-5 h-5 text-gray-500" />
            <span class="font-medium">End:</span>
            <span>{{ formatDateTime(event.end) }}</span>
          </div>
        </div>

        <Separator />

        <div>
          <div class="flex items-center gap-2 text-sm font-medium mb-2">
            <Users class="w-5 h-5 text-gray-500" />
            Attendees ({{ event.attendees.length }})
          </div>
          <div class="max-h-40 overflow-y-auto space-y-2">
            <div
              v-for="attendee in event.attendees"
              :key="attendee.email"
              class="flex items-center gap-2 p-2 bg-gray-50 rounded"
            >
              <div
                class="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center"
              >
                <span class="text-sm font-medium text-blue-600">
                  {{ attendee.name?.charAt(0)?.toUpperCase() || "?" }}
                </span>
              </div>
              <div class="flex-1 min-w-0">
                <p class="text-sm font-medium truncate">{{ attendee.name }}</p>
                <p class="text-xs text-gray-500 truncate">
                  {{ attendee.email }}
                </p>
              </div>
            </div>
            <p
              v-if="event.attendees.length === 0"
              class="text-sm text-gray-500"
            >
              No attendees
            </p>
          </div>
        </div>
      </div>
    </DrawerContent>
  </Drawer>
</template>
<script setup lang="ts">
import { ref, watch } from "vue";
import { Clock, Users } from "lucide-vue-next";

import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Badge } from "@/components/ui/badge";
import {
  EventInfo,
  statusColors,
  statusVariants,
} from "@/components/modules/calendar/details/appointments/appointments.types.ts";
import { Separator } from "@/components/ui/separator";

const props = defineProps<{
  event: EventInfo | null;
}>();

const openInternal = ref(false);

watch(
  () => props.event,
  (newEvent) => {
    openInternal.value = !!newEvent;
  },
  { immediate: true },
);

function getStatusColor(status: string | undefined): string {
  return (
    statusColors[status?.toLowerCase() || "default"] || statusColors.default
  );
}

function getStatusVariant(status: string | undefined) {
  return (
    statusVariants[status?.toLowerCase() || "default"] || statusVariants.default
  );
}

function formatDateTime(date: Date | null): string {
  if (!date) return "Unknown";
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}
</script>
