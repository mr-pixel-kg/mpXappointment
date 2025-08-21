<template>
  <Dialog
    :open="bookingStore.showContinueDialog"
    @update:open="handleDialogClose"
  >
    <DialogContent class="sm:max-w-md">
      <DialogHeader>
        <DialogTitle class="flex items-center gap-2">
          <RotateCcw class="h-5 w-5 text-primary" />
          Continue Previous Booking?
        </DialogTitle>
        <DialogDescription>
          We found data from a previous booking session. Would you like to
          continue where you left off or start fresh?
        </DialogDescription>
      </DialogHeader>

      <div class="space-y-4">
        <div class="bg-muted p-4 rounded-lg space-y-2 text-sm">
          <h4 class="font-medium">Saved Information:</h4>

          <div
            v-if="bookingStore.formData.timeSlot"
            class="flex items-center gap-2"
          >
            <Calendar class="w-4 h-4 text-muted-foreground" />
            <span>
              {{ formatDateTime(bookingStore.formData.timeSlot.start) }}
            </span>
          </div>

          <div
            v-if="bookingStore.currentStep > 1"
            class="flex items-center gap-2"
          >
            <FileText class="w-4 h-4 text-muted-foreground" />
            <span>
              Progress saved up to step {{ bookingStore.currentStep }}
            </span>
          </div>

          <div
            v-if="bookingStore.formData.attendees.length > 0"
            class="flex items-center gap-2"
          >
            <Users class="w-4 h-4 text-muted-foreground" />
            <span>
              {{ bookingStore.formData.attendees.length }} attendee{{
                bookingStore.formData.attendees.length > 1 ? "s" : ""
              }}
            </span>
          </div>

          <div
            v-if="
              Object.keys(bookingStore.formData.formSubmissionData || {})
                .length > 0
            "
            class="flex items-center gap-2"
          >
            <FileText class="w-4 h-4 text-muted-foreground" />
            <span>Additional form data saved</span>
          </div>
        </div>

        <div class="text-xs text-muted-foreground">
          This data is stored locally on your device and will be removed if you
          choose to start fresh.
        </div>
      </div>

      <DialogFooter class="flex gap-2 sm:gap-0">
        <Button
          variant="outline"
          class="flex-1 sm:flex-none"
          @click="handleStartFresh"
        >
          <RefreshCw class="w-4 h-4 mr-2" />
          Start Fresh
        </Button>
        <Button class="flex-1 sm:flex-none" @click="handleContinue">
          <ArrowRight class="w-4 h-4 mr-2" />
          Continue
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>

<script setup lang="ts">
import {
  Calendar,
  Users,
  FileText,
  RotateCcw,
  RefreshCw,
  ArrowRight,
} from "lucide-vue-next";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useBookingStore } from "@/stores/booking.store";

const bookingStore = useBookingStore();

const formatDateTime = (isoString: string): string => {
  const date = new Date(isoString);
  return date.toLocaleString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const handleContinue = (): void => {
  bookingStore.continueWithSavedData();
};

const handleStartFresh = (): void => {
  bookingStore.startFresh();
};

const handleDialogClose = (open: boolean): void => {
  if (!open) {
    bookingStore.startFresh();
  }
};
</script>
