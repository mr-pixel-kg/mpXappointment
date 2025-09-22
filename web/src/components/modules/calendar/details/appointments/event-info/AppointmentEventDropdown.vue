<template>
  <DropdownMenu v-model:open="openInternal">
    <DropdownMenuTrigger as-child>
      <div
        class="fixed w-0 h-0 pointer-events-none"
        :style="`left: ${position?.x}px; top: ${position?.y}px;`"
      />
    </DropdownMenuTrigger>

    <DropdownMenuContent class="w-80 p-0" align="center" side="bottom">
      <div class="p-4 bg-gray-50 border-b">
        <p class="text-base font-semibold mb-1">
          {{ event?.title || "" }}
        </p>
        <p class="text-sm text-gray-600">
          {{ event?.description || "No description" }}
        </p>
      </div>

      <div v-if="event" class="p-4 !space-y-3">
        <div class="flex items-center gap-2">
          <div
            class="w-2 h-2 rounded-full"
            :style="`background-color: ${getStatusColor(event.status)}`"
          ></div>
          <span class="text-sm font-medium">Status:</span>
          <Badge :variant="getStatusVariant(event.status)" class="text-xs">
            {{ event.status || "Unknown" }}
          </Badge>
        </div>

        <DropdownMenuSeparator />

        <div class="space-y-2">
          <div class="flex items-center gap-2 text-sm">
            <Clock class="w-4 h-4 text-gray-500" />
            <span class="font-medium">Start:</span>
            <span>{{ formatDateTime(event.start) }}</span>
          </div>
          <div class="flex items-center gap-2 text-sm">
            <Clock class="w-4 h-4 text-gray-500" />
            <span class="font-medium">End:</span>
            <span>{{ formatDateTime(event.end) }}</span>
          </div>
        </div>

        <DropdownMenuSeparator />

        <div class="space-y-2">
          <div class="flex items-center gap-2 text-sm font-medium">
            <Users class="w-4 h-4 text-gray-500" />
            Attendees ({{ event.attendees.length }})
          </div>
          <div class="max-h-32 overflow-y-auto space-y-2">
            <div
              v-for="attendee in event.attendees"
              :key="attendee.email"
              class="flex items-center gap-2 p-2 bg-gray-50 rounded"
            >
              <div
                class="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center"
              >
                <span class="text-sm font-medium text-blue-600">
                  {{ getAttendeeInitial(attendee) }}
                </span>
              </div>
              <div class="flex-1 min-w-0">
                <p class="text-sm font-medium truncate">
                  {{ getAttendeeName(attendee) }}
                </p>
                <p class="text-xs text-gray-500 truncate">
                  {{ attendee.email }}
                </p>
                <p v-if="attendee.phone" class="text-xs text-gray-500 truncate">
                  {{ attendee.phone }}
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

        <DropdownMenuSeparator v-if="event.appointment" />

        <div v-if="event.appointment" class="space-y-2">
          <div class="flex items-center gap-2 text-sm font-medium">
            Booking Details
          </div>
          <div class="space-y-1 text-xs text-gray-600">
            <div v-if="event.appointment.confirmationToken === null">
              <span class="font-medium">Confirmation:</span> Not required
            </div>
            <div v-else-if="event.appointment.confirmationExpiresAt">
              <span class="font-medium">Confirmation expires:</span>
              {{
                formatDateTime(
                  new Date(event.appointment.confirmationExpiresAt),
                )
              }}
            </div>
            <div v-if="event.appointment.source">
              <span class="font-medium">Source:</span>
              {{ event.appointment.source }}
            </div>
            <div v-if="event.appointment.formSubmission?.metadata?.deviceType">
              <span class="font-medium">Device:</span>
              {{ event.appointment.formSubmission.metadata.deviceType }}
            </div>
          </div>
        </div>
      </div>
    </DropdownMenuContent>
  </DropdownMenu>
</template>

<script setup lang="ts">
import { ref, watch } from "vue";
import { Clock, Users } from "lucide-vue-next";

import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import {
  EventInfo,
  statusColors,
  statusVariants,
} from "@/components/modules/calendar/details/appointments/appointments.types.ts";

const props = defineProps<{
  event: EventInfo | null;
  position: { x: number; y: number } | null;
}>();

const openInternal = ref(false);

watch(
  () => props.position,
  (pos) => {
    openInternal.value = !!pos;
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

function getAttendeeName(attendee: any): string {
  if (attendee.firstName && attendee.lastName) {
    return `${attendee.firstName} ${attendee.lastName}`;
  }
  if (attendee.name) {
    return attendee.name;
  }
  if (attendee.firstName) {
    return attendee.firstName;
  }
  if (attendee.lastName) {
    return attendee.lastName;
  }
  return attendee.email;
}

function getAttendeeInitial(attendee: any): string {
  if (attendee.firstName) {
    return attendee.firstName.charAt(0).toUpperCase();
  }
  if (attendee.name) {
    return attendee.name.charAt(0).toUpperCase();
  }
  if (attendee.email) {
    return attendee.email.charAt(0).toUpperCase();
  }
  return "?";
}
</script>
