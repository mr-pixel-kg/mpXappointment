<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { Check, CheckCircle, ChevronLeft, ChevronRight } from "lucide-vue-next";
import { useRoute } from "vue-router";

import { useExternalStore } from "@/stores/external.store";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import DynamicStep from "@/views/external/steps/DynamicStep.vue";
import { CommonFormStepName } from "@/services/calendar.service.ts";
import DateTimePickerStep from "@/views/external/steps/DateTimePickerStep.vue";
import PersonalInformationStep from "@/views/external/steps/PersonalInformationStep.vue";
import ContinueBookingDialog from "@/views/external/dialogs/ContinueBookingDialog.vue";

const route = useRoute();
const store = useExternalStore();

onMounted(() => {
  const orgSlug = route.params.orgSlug as string;
  const calendarSlug = route.params.calendarSlug as string;
  store.fetchOrganization(orgSlug);
  store.fetchCalendar(calendarSlug);
});

const currentStep = computed(() => store.currentStep);
const totalSteps = computed(() => store.totalSteps);
const isBooking = computed(() => store.isLoading);
const showSuccessDialog = computed({
  get: () => store.showSuccessDialog,
  set: (val) => (store.showSuccessDialog = val),
});
const booked = computed(() => store.bookedAppointment);
const canConfirm = computed(
  () => store.isReadyToSubmit && store.areAllStepsValid,
);

const showResumeDialog = ref(false);

onMounted(() => {
  if (store.hasSavedFormData) {
    showResumeDialog.value = true;
  }
});
const canProceed = computed(() => store.isCurrentStepValid);

function nextStep() {
  if (canProceed.value) {
    store.nextStep();
  }
}
const stepToRender = computed(() => {
  const step = store.calendar?.formSteps?.[currentStep.value - 1];
  if (!step) return null;

  switch (step.stepName) {
    case CommonFormStepName.DateTimePicker:
      return DateTimePickerStep;
    case CommonFormStepName.PersonalInformation:
      return PersonalInformationStep;
    default:
      return DynamicStep;
  }
});
function previousStep() {
  store.prevStep();
}

function handleConfirmBooking() {
  const calendarId = store.calendar?.id;
  if (calendarId && canConfirm.value) {
    store.submitBooking(calendarId);
  }
}
</script>

<template>
  <div class="container mx-auto p-6 max-w-4xl">
    <div class="space-y-6">
      <div class="text-center space-y-2">
        <h1 class="text-3xl font-bold tracking-tight">Book Your Appointment</h1>
        <p class="text-muted-foreground">
          Schedule your appointment in just a few steps.
        </p>
      </div>

      <div class="w-full bg-muted rounded-full h-2">
        <div
          class="bg-primary h-2 rounded-full transition-all duration-300 ease-in-out"
          :style="{ width: `${(currentStep / totalSteps) * 100}%` }"
        />
      </div>

      <div class="flex justify-center items-center flex-wrap gap-4 mb-8">
        <div
          v-for="index in totalSteps"
          :key="index"
          class="flex items-center gap-2"
          @click="store.goToStep(index)"
        >
          <div
            :class="[
              'w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium transition-all',
              currentStep > index
                ? 'bg-primary text-white'
                : currentStep === index
                  ? store.isCurrentStepValid
                    ? 'bg-primary text-white ring-2 ring-primary ring-offset-2'
                    : 'bg-yellow-500 text-white ring-2 ring-yellow-500 ring-offset-2'
                  : store.stepStates[index]?.isValid
                    ? 'bg-green-500 text-white'
                    : 'bg-muted text-muted-foreground',
            ]"
          >
            <Check
              v-if="currentStep > index || store.stepStates[index]?.isValid"
              class="w-4 h-4"
            />
            <span v-else>{{ index }}</span>
          </div>
          <ChevronRight
            v-if="index < totalSteps"
            class="w-4 h-4 text-muted-foreground"
          />
        </div>
      </div>

      <Card class="border-0 shadow-lg">
        <CardContent class="p-8">
          <div class="relative">
            <component
              :is="stepToRender"
              v-if="stepToRender"
              :step="store.calendar?.formSteps[currentStep - 1]"
              :step-index="currentStep"
              :form-data="store.formData"
            />
          </div>

          <div class="flex justify-between items-center mt-8 pt-6 border-t">
            <Button
              variant="outline"
              :disabled="currentStep === 1"
              @click="previousStep"
            >
              <ChevronLeft class="w-4 h-4 mr-2" />
              Previous
            </Button>

            <div class="flex space-x-2">
              <Button
                v-if="currentStep < totalSteps"
                :disabled="!canProceed"
                @click="nextStep"
              >
                Next
                <ChevronRight class="w-4 h-4 ml-2" />
              </Button>

              <Button
                v-if="currentStep === totalSteps"
                :disabled="!canConfirm || isBooking"
                @click="handleConfirmBooking"
              >
                <div v-if="isBooking" class="flex items-center">
                  <div
                    class="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"
                  ></div>
                  Booking...
                </div>
                <div v-else class="flex items-center">
                  <CheckCircle class="w-4 h-4 mr-2" />
                  Confirm Booking
                </div>
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>

    <Dialog
      :open="showSuccessDialog"
      @update:open="(val) => (showSuccessDialog = val)"
    >
      <DialogContent class="sm:max-w-md">
        <DialogHeader>
          <DialogTitle class="flex items-center gap-2">
            <CheckCircle class="h-5 w-5 text-green-600" />
            Booking Confirmed!
          </DialogTitle>
        </DialogHeader>

        <div class="space-y-4">
          <p class="text-muted-foreground">
            Your appointment has been successfully booked. You'll receive a
            confirmation email shortly.
          </p>

          <div class="bg-muted p-4 rounded-lg space-y-2 text-sm">
            <p>
              <strong>Date:</strong>
              {{
                booked?.start
                  ? new Date(booked.start).toLocaleDateString()
                  : "N/A"
              }}
            </p>
            <p>
              <strong>Time:</strong>
              {{
                booked?.start
                  ? new Date(booked.start).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })
                  : "N/A"
              }}
            </p>
          </div>
        </div>

        <DialogFooter class="mt-4">
          <Button @click="store.resetForm()">Book Another</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
  <ContinueBookingDialog
    :open="showResumeDialog"
    @update:open="(val) => (showResumeDialog = val)"
    @start-new="store.resetForm"
  />
</template>
