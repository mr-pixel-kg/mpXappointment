<template>
  <div class="container mx-auto p-6 max-w-2xl">
    <div v-if="bookingStore.error" class="mb-6">
      <Alert variant="destructive">
        <AlertCircle class="h-4 w-4" />
        <AlertTitle>Error</AlertTitle>
        <AlertDescription>{{ bookingStore.error }}</AlertDescription>
      </Alert>
    </div>

    <div
      v-if="!bookingStore.calendar && bookingStore.isLoading"
      class="text-center py-12"
    >
      <div
        class="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"
      ></div>
      <p class="text-muted-foreground">Loading booking form...</p>
    </div>

    <div v-else-if="bookingStore.calendar" class="space-y-6">
      <div class="w-full bg-muted rounded-full h-2">
        <div
          class="bg-primary h-2 rounded-full transition-all duration-300 ease-in-out"
          :style="{
            width: `${totalSteps > 0 ? (currentStep / totalSteps) * 100 : 0}%`,
          }"
        />
      </div>
      <div class="w-full h-full justify-center">
        <div class="flex justify-center">
          <Avatar class="rounded-lg w-40 h-40">
            <AvatarImage
              class="rounded-lg object-cover"
              :src="bookingStore.calendar?.icon?.url || ''"
            />
            <AvatarFallback class="rounded-lg">CN</AvatarFallback>
          </Avatar>
        </div>
      </div>

      <div
        v-if="totalSteps > 0"
        class="flex justify-center items-center flex-wrap gap-4"
      >
        <div
          v-for="stepNumber in totalSteps"
          :key="stepNumber"
          class="flex items-center gap-2"
        >
          <button
            type="button"
            :class="[
              'w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium transition-all',
              'focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2',
              currentStep > stepNumber
                ? 'bg-primary text-white'
                : currentStep === stepNumber
                  ? 'bg-primary text-white ring-2 ring-primary ring-offset-2'
                  : 'bg-muted text-muted-foreground hover:bg-muted/80',
            ]"
            @click="goToStep(stepNumber)"
          >
            <Check v-if="currentStep > stepNumber" class="w-4 h-4" />
            <span v-else>{{ stepNumber }}</span>
          </button>
          <ChevronRight
            v-if="stepNumber < totalSteps"
            class="w-4 h-4 text-muted-foreground"
          />
        </div>
      </div>

      <Card class="border-0 shadow-lg">
        <CardContent class="px-6">
          <template v-if="bookingStore.formDefinition">
            <!-- Form has steps -->
            <template v-if="bookingStore.formDefinition.steps.length > 0">
              <div
                v-for="(step, index) in bookingStore.formDefinition.steps"
                :key="`${bookingStore.formDefinition.formId}-${index}`"
              >
                <component
                  :is="getStepComponent(step)"
                  v-show="currentStep === index + 1"
                  :step="step"
                  :step-index="index + 1"
                  @step-validation="handleStepValidation"
                />
              </div>
            </template>

            <!-- Form has no steps -->
            <div v-else class="text-center py-16">
              <CheckCircle class="w-16 h-16 text-green-500 mx-auto mb-4" />
              <h3 class="text-xl font-semibold text-gray-900 mb-2">
                Ready to complete your booking!
              </h3>
              <p class="text-muted-foreground mb-6">
                This booking form doesn't require any additional information.
                Click the button below to confirm your appointment.
              </p>
            </div>
          </template>
          <div
            v-else-if="bookingStore.calendar && !bookingStore.formDefinition"
            class="text-center py-12"
          >
            <p class="text-muted-foreground">
              No form has been assigned to this calendar.
            </p>
          </div>

          <div class="flex justify-between items-center mt-8 pt-6 border-t">
            <!-- Navigation for forms with steps -->
            <template v-if="totalSteps > 0">
              <Button
                variant="outline"
                :disabled="currentStep === 1 || bookingStore.isLoading"
                @click="bookingStore.prevStep()"
              >
                <ChevronLeft class="w-4 h-4 mr-2" />
                Previous
              </Button>

              <div class="flex space-x-2">
                <Button
                  v-if="currentStep < totalSteps"
                  :disabled="
                    !bookingStore.isCurrentStepValid || bookingStore.isLoading
                  "
                  @click="bookingStore.nextStep()"
                >
                  Next
                  <ChevronRight class="w-4 h-4 ml-2" />
                </Button>

                <Button
                  v-if="currentStep === totalSteps"
                  :disabled="!bookingStore.canSubmit || bookingStore.isLoading"
                  @click="handleSubmit"
                >
                  <div v-if="bookingStore.isLoading" class="flex items-center">
                    <div
                      class="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"
                    ></div>
                    Booking...
                  </div>
                  <div v-else class="flex items-center">
                    <CheckCircle class="w-4 h-4 mr-2" />
                    Complete Booking
                  </div>
                </Button>
              </div>
            </template>

            <!-- Navigation for forms with no steps -->
            <template v-else>
              <div></div>
              <!-- Spacer for left side -->
              <Button :disabled="bookingStore.isLoading" @click="handleSubmit">
                <div v-if="bookingStore.isLoading" class="flex items-center">
                  <div
                    class="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"
                  ></div>
                  Booking...
                </div>
                <div v-else class="flex items-center">
                  <CheckCircle class="w-4 h-4 mr-2" />
                  Complete Booking
                </div>
              </Button>
            </template>
          </div>
        </CardContent>
      </Card>
    </div>

    <ContinueBookingDialog />

    <Dialog v-model:open="bookingStore.showSuccessDialog">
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

          <div
            v-if="bookingStore.bookedAppointment"
            class="bg-muted p-4 rounded-lg space-y-2 text-sm"
          >
            <p>
              <strong>Date:</strong>
              {{ formatDate(bookingStore.bookedAppointment.start) }}
            </p>
            <p>
              <strong>Time:</strong>
              {{ formatTime(bookingStore.bookedAppointment.start) }} -
              {{ formatTime(bookingStore.bookedAppointment.end) }}
            </p>
          </div>
        </div>

        <DialogFooter class="mt-4">
          <Button @click="bookingStore.resetAll()">Book Another</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, type DefineComponent } from "vue";
import { useRoute } from "vue-router";
import {
  Check,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
} from "lucide-vue-next";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FormTemplate, StepType, type Step } from "@/services/forms.service";
import DateTimePickerStep from "@/views/external/steps/DateTimePickerStep.vue";
import PersonalInformationStep from "@/views/external/steps/PersonalInformationStep.vue";
import AttendeeManagementStep from "@/views/external/steps/AttendeeManagementStep.vue";
import DynamicStep from "@/views/external/steps/DynamicStep.vue";
import ContinueBookingDialog from "@/views/external/dialogs/ContinueBookingDialog.vue";
import { useBookingStore } from "@/stores/booking.store";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";

type StepComponent = DefineComponent<any, any, any>;
type StepComponentsMap = Record<string, StepComponent>;

const route = useRoute();
const bookingStore = useBookingStore();

const currentStep = computed(() => bookingStore.currentStep);
const totalSteps = computed(() => bookingStore.totalSteps);

const stepComponents: StepComponentsMap = {
  [FormTemplate.DATE_TIME_PICKER]: DateTimePickerStep,
  [FormTemplate.PERSONAL_INFORMATION]: PersonalInformationStep,
  [FormTemplate.ATTENDEE_MANAGEMENT]: AttendeeManagementStep,
  dateTimePickerStep: DateTimePickerStep,
  personalInformation: PersonalInformationStep,
  attendeeManagement: AttendeeManagementStep,
  default: DynamicStep,
};

function getStepComponent(step: Step | string | any): StepComponent {
  if (step.type === StepType.TEMPLATE && step.templateName) {
    return (
      stepComponents[step.templateName as keyof typeof stepComponents] ||
      stepComponents.default
    );
  }

  if (step.type === StepType.DYNAMIC || step.fields) {
    return stepComponents.default;
  }

  if (typeof step === "string" || step.stepName) {
    const stepName = typeof step === "string" ? step : step.stepName;
    return (
      stepComponents[stepName as keyof typeof stepComponents] ||
      stepComponents.default
    );
  }

  return stepComponents.default;
}

const handleStepValidation = (isValid: boolean): void => {
  bookingStore.updateStepValidation(currentStep.value, isValid);
};

const goToStep = (step: number): void => {
  bookingStore.goToStep(step);
};

const handleSubmit = async (): Promise<void> => {
  if (!bookingStore.calendar?.slug) return;

  try {
    await bookingStore.submitBooking(bookingStore.calendar.slug);
  } catch (error) {
    console.error("Booking submission failed:", error);
  }
};

const formatDate = (dateString: string): string => {
  return new Date(dateString).toLocaleDateString();
};

const formatTime = (dateString: string): string => {
  return new Date(dateString).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
};

onMounted(async () => {
  const orgSlug = route.params.orgSlug as string;
  const calendarSlug = route.params.calendarSlug as string;

  if (!orgSlug || !calendarSlug) {
    bookingStore.error = "Invalid booking URL";
    return;
  }

  try {
    await Promise.all([
      bookingStore.fetchOrganization(orgSlug),
      bookingStore.fetchCalendar(calendarSlug),
    ]);
  } catch (error) {
    console.error("Failed to load booking data:", error);
  }
});
</script>
