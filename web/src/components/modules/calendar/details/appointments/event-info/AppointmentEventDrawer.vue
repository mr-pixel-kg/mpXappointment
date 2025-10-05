<template>
  <AlertDialog v-model:open="showCancelDialog">
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>Cancel Appointment?</AlertDialogTitle>
        <AlertDialogDescription>
          Are you sure you want to cancel this appointment? This action cannot
          be undone.
        </AlertDialogDescription>
      </AlertDialogHeader>
      <div class="my-4">
        <label class="text-sm font-medium mb-2 block"
          >Cancellation Reason (Optional)</label
        >
        <Textarea
          v-model="cancellationReason"
          placeholder="Enter a reason for cancellation..."
          class="min-h-[80px]"
          :disabled="isCancelling"
        />
      </div>
      <AlertDialogFooter>
        <AlertDialogCancel :disabled="isCancelling"
          >Keep Appointment</AlertDialogCancel
        >
        <AlertDialogAction
          :disabled="isCancelling"
          class="bg-destructive hover:bg-destructive/90"
          @click.prevent="handleCancelAppointment"
        >
          <span v-if="isCancelling" class="flex items-center gap-2">
            <span
              class="animate-spin rounded-full h-4 w-4 border-b-2 border-white"
            ></span>
            Cancelling...
          </span>
          <span v-else>Cancel Appointment</span>
        </AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>

  <Drawer
    :open="openInternal"
    size="full"
    placement="bottom"
    @update:open="handleOpenChange"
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

        <Separator v-if="event.appointment" />

        <div v-if="event.appointment" class="space-y-2">
          <div class="flex items-center gap-2 text-sm font-medium">
            Booking Details
          </div>
          <div class="space-y-1 text-sm text-gray-600">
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
            <div
              v-if="
                event.appointment.source ||
                event.appointment.formSubmission?.metadata?.source
              "
            >
              <span class="font-medium">Source:</span>
              {{
                event.appointment.source ||
                event.appointment.formSubmission?.metadata?.source
              }}
            </div>
            <div
              v-if="
                event.appointment.deviceType ||
                event.appointment.formSubmission?.metadata?.deviceType
              "
            >
              <span class="font-medium">Device:</span>
              {{
                event.appointment.deviceType ||
                event.appointment.formSubmission?.metadata?.deviceType
              }}
            </div>
            <div v-if="event.appointment.ip">
              <span class="font-medium">IP Address:</span>
              {{ event.appointment.ip }}
            </div>
            <div v-if="event.appointment.userAgent">
              <span class="font-medium">User Agent:</span>
              <div class="text-xs text-gray-500 break-all">
                {{ event.appointment.userAgent }}
              </div>
            </div>
          </div>
        </div>

        <Separator
          v-if="
            event.status?.toLowerCase() === 'cancelled' &&
            event.appointment?.cancellationReason
          "
        />

        <div
          v-if="
            event.status?.toLowerCase() === 'cancelled' &&
            event.appointment?.cancellationReason
          "
          class="space-y-2"
        >
          <div class="flex items-center gap-2 text-sm font-medium">
            <AlertCircle class="w-5 h-5 text-red-500" />
            Cancellation Reason
          </div>
          <div class="p-3 bg-gray-50 rounded-md border border-gray-200">
            <p class="text-sm text-gray-700">
              {{ event.appointment.cancellationReason }}
            </p>
          </div>
        </div>

        <Separator v-if="event.status?.toLowerCase() !== 'cancelled'" />

        <div
          v-if="event.status?.toLowerCase() !== 'cancelled'"
          class="flex gap-2"
        >
          <Button
            variant="destructive"
            size="default"
            class="w-full"
            @click="openCancelDialog"
          >
            <XCircle class="w-4 h-4 mr-2" />
            Cancel Appointment
          </Button>
        </div>
      </div>
    </DrawerContent>
  </Drawer>
</template>
<script setup lang="ts">
import { ref, watch } from "vue";
import { Clock, Users, XCircle, AlertCircle } from "lucide-vue-next";
import { toast } from "vue-sonner";

import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import AppointmentService, {
  EventInfo,
  statusColors,
  statusVariants,
} from "@/services/appointment.service";

const props = defineProps<{
  event: EventInfo | null;
  position?: { x: number; y: number } | null;
}>();

const emit = defineEmits<{
  (e: "cancelled"): void;
  (e: "close"): void;
}>();

const openInternal = ref(false);
const showCancelDialog = ref(false);
const cancellationReason = ref("");
const isCancelling = ref(false);

watch(
  () => props.event,
  (newEvent) => {
    if (newEvent) {
      openInternal.value = true;
    }
  },
  { immediate: true },
);

function handleOpenChange(isOpen: boolean) {
  openInternal.value = isOpen;
  if (!isOpen) {
    emit("close");
  }
}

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

function openCancelDialog() {
  showCancelDialog.value = true;
  openInternal.value = false;
}

async function handleCancelAppointment() {
  if (!props.event?.appointment?.id) {
    toast.error("Unable to cancel appointment");
    return;
  }

  try {
    isCancelling.value = true;

    await AppointmentService.cancelAppointment(
      props.event.appointment.id,
      undefined,
      cancellationReason.value || undefined,
    );

    toast.success("Appointment cancelled successfully");
    showCancelDialog.value = false;
    cancellationReason.value = "";
    emit("cancelled");
  } catch (error: any) {
    console.error("Failed to cancel appointment:", error);
    toast.error(error.message || "Failed to cancel appointment");
  } finally {
    isCancelling.value = false;
  }
}
</script>
