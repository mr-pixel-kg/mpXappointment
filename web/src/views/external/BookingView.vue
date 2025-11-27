<template>
  <div class="min-h-screen flex flex-col">
    <div class="container mx-auto p-6 max-w-2xl flex-grow">
      <div v-if="isCalendarDeactivated" class="mb-6">
        <Alert variant="destructive">
          <AlertCircle class="h-4 w-4" />
          <AlertTitle>{{
            t("external.booking.calendarDeactivated")
          }}</AlertTitle>
          <AlertDescription>
            {{ t("external.booking.calendarDeactivatedMessage") }}
          </AlertDescription>
        </Alert>
      </div>

      <div v-else-if="bookingStore.error" class="mb-6">
        <Alert variant="destructive">
          <AlertCircle class="h-4 w-4" />
          <AlertTitle>{{ t("external.common.error") }}</AlertTitle>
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
        <p class="text-muted-foreground">
          {{ t("external.booking.loadingForm") }}
        </p>
      </div>

      <div
        v-else-if="bookingStore.calendar && !isCalendarDeactivated"
        class="space-y-6"
      >
        <Card>
          <CardHeader class="space-y-6">
            <div class="w-full bg-muted rounded-full h-2">
              <div
                class="bg-primary h-2 rounded-full transition-all duration-300 ease-in-out"
                :style="{
                  width: `${totalSteps > 0 ? ((currentStepIndex + 1) / totalSteps) * 100 : 0}%`,
                }"
              />
            </div>
            <div class="w-full h-full justify-center">
              <div class="flex justify-center">
                <Avatar
                  v-if="bookingStore.calendar?.icon?.url"
                  class="rounded-lg w-40 h-40"
                >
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
                    currentStepIndex + 1 > stepNumber
                      ? 'bg-primary text-white'
                      : currentStepIndex + 1 === stepNumber
                        ? 'bg-primary text-white ring-2 ring-primary ring-offset-2'
                        : 'bg-muted text-muted-foreground hover:bg-muted/80',
                  ]"
                  @click="goToStep(stepNumber - 1)"
                >
                  <Check
                    v-if="currentStepIndex + 1 > stepNumber"
                    class="w-4 h-4"
                  />
                  <span v-else>{{ stepNumber }}</span>
                </button>
                <ChevronRight
                  v-if="stepNumber < totalSteps"
                  class="w-4 h-4 text-muted-foreground"
                />
              </div>
            </div>
          </CardHeader>

          <CardContent class="px-6">
            <template v-if="bookingStore.form">
              <!-- Form has steps -->
              <template v-if="bookingStore.form.steps.length > 0">
                <div
                  v-for="(step, index) in bookingStore.form.steps"
                  :key="`${bookingStore.form.id}-${index}`"
                >
                  <component
                    :is="getStepComponent(step)"
                    v-show="currentStepIndex === index"
                    :ref="
                      (el: any) => {
                        if (el) stepRefs[index] = el;
                      }
                    "
                    :step="step"
                    :step-index="index"
                  />
                </div>
              </template>

              <!-- Form has no steps -->
              <div v-else class="text-center py-16">
                <CheckCircle class="w-16 h-16 text-green-500 mx-auto mb-4" />
                <h3 class="text-xl font-semibold text-gray-900 mb-2">
                  {{ t("external.booking.readyToComplete") }}
                </h3>
                <p class="text-muted-foreground mb-6">
                  {{ t("external.booking.noAdditionalInfoRequired") }}
                </p>
              </div>
            </template>
            <div
              v-else-if="bookingStore.calendar && !bookingStore.form"
              class="text-center py-12"
            >
              <p class="text-muted-foreground">
                {{ t("external.booking.noFormAssigned") }}
              </p>
            </div>

            <div class="flex justify-between items-center mt-8 pt-6 border-t">
              <!-- Navigation for forms with steps -->
              <template v-if="totalSteps > 0">
                <Button
                  variant="outline"
                  :disabled="currentStepIndex === 0 || bookingStore.isLoading"
                  @click="bookingStore.prevStep()"
                >
                  <ChevronLeft class="w-4 h-4 mr-2" />
                  {{ t("external.common.previous") }}
                </Button>

                <div class="flex space-x-2">
                  <Button
                    v-if="currentStepIndex < totalSteps - 1"
                    :disabled="bookingStore.isLoading || !currentStepIsValid"
                    @click="bookingStore.nextStep()"
                  >
                    {{ t("external.common.next") }}
                    <ChevronRight class="w-4 h-4 ml-2" />
                  </Button>

                  <Button
                    v-if="currentStepIndex === totalSteps - 1"
                    :disabled="
                      !bookingStore.canSubmit ||
                      bookingStore.isSubmitting ||
                      !allStepsValid
                    "
                    @click="handleSubmit"
                  >
                    <div
                      v-if="bookingStore.isSubmitting"
                      class="flex items-center"
                    >
                      <div
                        class="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"
                      ></div>
                      {{ t("external.booking.booking") }}
                    </div>
                    <div v-else class="flex items-center">
                      <CheckCircle class="w-4 h-4 mr-2" />
                      {{ t("external.booking.completeBooking") }}
                    </div>
                  </Button>
                </div>
              </template>

              <!-- Navigation for forms with no steps -->
              <template v-else>
                <div></div>
                <!-- Spacer for left side -->
                <Button
                  :disabled="
                    !bookingStore.canSubmit ||
                    bookingStore.isSubmitting ||
                    !allStepsValid
                  "
                  @click="handleSubmit"
                >
                  <div
                    v-if="bookingStore.isSubmitting"
                    class="flex items-center"
                  >
                    <div
                      class="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"
                    ></div>
                    {{ t("external.booking.booking") }}
                  </div>
                  <div v-else class="flex items-center">
                    <CheckCircle class="w-4 h-4 mr-2" />
                    {{ t("external.booking.completeBooking") }}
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
              {{
                bookingStore.bookingResult?.confirmationRequired
                  ? t("external.booking.bookingSubmitted")
                  : t("external.booking.bookingConfirmed")
              }}
            </DialogTitle>
          </DialogHeader>

          <div class="space-y-4">
            <p class="text-muted-foreground">
              {{
                bookingStore.successMessage ||
                t("external.booking.defaultSuccessMessage")
              }}
            </p>

            <div
              v-if="getTimeSlotForDisplay()"
              class="bg-muted p-4 rounded-lg space-y-2 text-sm"
            >
              <p>
                <strong>{{ t("external.common.date") }}:</strong>
                {{ formatDate(getTimeSlotForDisplay()!.start) }}
              </p>
              <p>
                <strong>{{ t("external.common.time") }}:</strong>
                {{ formatTime(getTimeSlotForDisplay()!.start) }} -
                {{ formatTime(getTimeSlotForDisplay()!.end) }}
              </p>
              <p v-if="bookingStore.bookingResult?.confirmationRequired">
                <strong>{{ t("external.common.status") }}:</strong>
                {{ t("external.booking.pendingConfirmation") }}
              </p>
            </div>
          </div>

          <DialogFooter class="mt-4">
            <Button @click="bookingStore.resetAll()">{{
              t("external.booking.bookAnother")
            }}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
    <div class="container mx-auto p-6 max-w-2xl text-center">
      <p class="text-muted-foreground">
        <a href="https://www.mpxappointment.app" class="underline"
          >mpXappointment</a
        >
        {{ t("external.footer.craftedWith") }}
        <a href="https://www.mr-pixel.de" class="underline">mr. pixel</a>
        {{ t("external.footer.inBavaria") }}
      </p>
      <p class="mt-2 space-x-4">
        <a href="https://mr-pixel.de/impressum/">{{
          t("external.footer.imprint")
        }}</a>
        <a href="https://mr-pixel.de/datenschutz/">{{
          t("external.footer.privacy")
        }}</a>
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, type DefineComponent } from "vue";
import { useRoute } from "vue-router";
import { useI18n } from "vue-i18n";
import {
  Check,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
} from "lucide-vue-next";

const { t } = useI18n();

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { StepTemplateType, type FormStep } from "@/services/forms.service";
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

const currentStepIndex = computed(() => bookingStore.currentStepIndex);
const totalSteps = computed(() => bookingStore.totalSteps);

const isCalendarDeactivated = computed(() => {
  return (
    bookingStore.error?.includes("deactivated") ||
    bookingStore.error?.includes("not accepting bookings")
  );
});

// Step component refs for validation
const stepRefs = ref<any[]>([]);

// Current step validation
const currentStepIsValid = computed(() => {
  const currentStepRef = stepRefs.value[currentStepIndex.value];
  return currentStepRef?.isValid ?? false;
});

// All steps validation
const allStepsValid = computed(() => {
  if (stepRefs.value.length === 0) return true;
  return stepRefs.value.every((stepRef) => stepRef?.isValid ?? false);
});

const stepComponents: StepComponentsMap = {
  [StepTemplateType.DATE_TIME_SELECT]: DateTimePickerStep as any,
  [StepTemplateType.CONTACT_INFO]: PersonalInformationStep as any,
  dateTimePickerStep: DateTimePickerStep as any,
  personalInformation: PersonalInformationStep as any,
  attendeeManagement: AttendeeManagementStep as any,
  default: DynamicStep as any,
};

function getStepComponent(step: FormStep | string | any): StepComponent {
  // Handle template steps (new structure)
  if (step.template) {
    return (
      stepComponents[step.template as keyof typeof stepComponents] ||
      stepComponents.default
    );
  }

  // Handle custom steps with fields
  if (step.fields && step.fields.length > 0) {
    return stepComponents.default;
  }

  // Handle legacy string-based step identification
  if (typeof step === "string" || step.stepName) {
    const stepName = typeof step === "string" ? step : step.stepName;
    return (
      stepComponents[stepName as keyof typeof stepComponents] ||
      stepComponents.default
    );
  }

  return stepComponents.default;
}

const goToStep = (stepIndex: number): void => {
  bookingStore.setCurrentStep(stepIndex);
};

const handleSubmit = async (): Promise<void> => {
  const orgSlug = route.params.orgSlug as string;
  const calendarSlug = route.params.calendarSlug as string;

  if (!orgSlug || !calendarSlug) return;

  try {
    await bookingStore.submitBooking(orgSlug, calendarSlug);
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

const getTimeSlotForDisplay = () => {
  for (const stepData of bookingStore.formData) {
    if (stepData?.timeSlot) {
      return stepData.timeSlot;
    }
  }
  return null;
};

onMounted(async () => {
  const orgSlug = route.params.orgSlug as string;
  const calendarSlug = route.params.calendarSlug as string;

  if (!orgSlug || !calendarSlug) {
    console.error("Invalid booking URL - missing orgSlug or calendarSlug");
    return;
  }

  try {
    await Promise.all([
      bookingStore.fetchOrganization(orgSlug),
      bookingStore.fetchCalendar(orgSlug, calendarSlug),
    ]);
  } catch (error) {
    console.error("Failed to load booking data:", error);
  }
});
</script>
