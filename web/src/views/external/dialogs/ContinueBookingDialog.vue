<template>
  <Dialog
    :open="bookingStore.showContinueDialog"
    @update:open="handleDialogClose"
  >
    <DialogContent class="sm:max-w-md">
      <DialogHeader>
        <DialogTitle class="flex items-center gap-2">
          <RotateCcw class="h-5 w-5 text-primary" />
          {{ t("external.dialogs.continueBooking.title") }}
        </DialogTitle>
        <DialogDescription>
          {{ t("external.dialogs.continueBooking.description") }}
        </DialogDescription>
      </DialogHeader>

      <div class="space-y-4">
        <div class="bg-muted p-4 rounded-lg space-y-2 text-sm">
          <h4 class="font-medium">
            {{ t("external.dialogs.continueBooking.savedInfo") }}
          </h4>

          <div v-if="bookingStore.timeSlot" class="flex items-center gap-2">
            <Calendar class="w-4 h-4 text-muted-foreground" />
            <span>
              {{ formatDateTime(bookingStore.timeSlot.start) }}
            </span>
          </div>

          <div
            v-if="bookingStore.currentStepIndex > 0"
            class="flex items-center gap-2"
          >
            <FileText class="w-4 h-4 text-muted-foreground" />
            <span>
              {{
                t("external.dialogs.continueBooking.progressSaved", {
                  step: bookingStore.currentStepIndex + 1,
                })
              }}
            </span>
          </div>

          <div
            v-if="Object.keys(bookingStore.formData).length > 0"
            class="flex items-center gap-2"
          >
            <FileText class="w-4 h-4 text-muted-foreground" />
            <span>{{
              t("external.dialogs.continueBooking.formDataSaved")
            }}</span>
          </div>
        </div>

        <div class="text-xs text-muted-foreground">
          {{ t("external.dialogs.continueBooking.localStorageInfo") }}
        </div>
      </div>

      <DialogFooter class="flex gap-2 sm:gap-0">
        <Button
          variant="outline"
          class="flex-1 sm:flex-none"
          @click="handleStartFresh"
        >
          <RefreshCw class="w-4 h-4 mr-2" />
          {{ t("external.dialogs.continueBooking.startFresh") }}
        </Button>
        <Button class="flex-1 sm:flex-none" @click="handleContinue">
          <ArrowRight class="w-4 h-4 mr-2" />
          {{ t("external.dialogs.continueBooking.continue") }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>

<script setup lang="ts">
import { useI18n } from "vue-i18n";
import {
  Calendar,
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

const { t } = useI18n();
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
