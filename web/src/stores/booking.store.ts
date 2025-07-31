import { defineStore } from "pinia";
import { ref, computed } from "vue";

import type { Organization } from "@/services/organization.service";
import type { Calendar } from "@/services/calendar.service";
import type { TimeSlot } from "@/services/external.service";
import type {
  Attendee,
  CreateAppointmentPayload,
  Appointment,
} from "@/services/appointment.service";
import ExternalService, {
  type AvailableSlotsQuery,
} from "@/services/external.service";
import AppointmentService, {
  BookingSource,
} from "@/services/appointment.service";

interface BookingFormData {
  timeSlot: TimeSlot | null;
  attendees: Attendee[];
  stepData: Record<number, Record<string, any>>;
}

interface StepValidation {
  isValid: boolean;
  errors: Record<string, string>;
}

function createEmptyFormData(): BookingFormData {
  return {
    timeSlot: null,
    attendees: [],
    stepData: {},
  };
}

export const useBookingStore = defineStore(
  "booking",
  () => {
    const organization = ref<Organization | null>(null);
    const calendar = ref<Calendar | null>(null);
    const availableSlots = ref<TimeSlot[]>([]);
    const formData = ref<BookingFormData>(createEmptyFormData());
    const currentStep = ref(1);
    const stepValidations = ref<Record<number, StepValidation>>({});
    const isLoading = ref(false);
    const error = ref<string | null>(null);
    const showSuccessDialog = ref(false);
    const showContinueDialog = ref(false);
    const bookedAppointment = ref<Appointment | null>(null);

    const totalSteps = computed(() => calendar.value?.formSteps?.length || 0);
    const isCurrentStepValid = computed(
      () => stepValidations.value[currentStep.value]?.isValid || false,
    );
    const currentStepErrors = computed(
      () => stepValidations.value[currentStep.value]?.errors || {},
    );
    const allStepsValid = computed(() => {
      if (totalSteps.value === 0) return false;
      for (let i = 1; i <= totalSteps.value; i++) {
        if (!stepValidations.value[i]?.isValid) return false;
      }
      return true;
    });
    const canSubmit = computed(() => {
      return (
        formData.value.timeSlot &&
        formData.value.attendees.length > 0 &&
        allStepsValid.value
      );
    });

    const hasPersistedData = computed(() => {
      return !!(
        formData.value.timeSlot ||
        formData.value.attendees.length > 0 ||
        Object.values(formData.value.stepData).some((stepData) =>
          Object.values(stepData || {}).some(
            (value) => value !== null && value !== undefined && value !== "",
          ),
        )
      );
    });

    const generateULMCode = (): string => {
      const timestamp = Date.now();
      const random = Math.random().toString(36).substring(2, 8).toUpperCase();
      return `ULM-${timestamp}-${random}`;
    };

    const getDeviceType = (): string => {
      const userAgent = navigator.userAgent;
      if (/Mobi|Android/i.test(userAgent)) return "mobile";
      if (/Tablet|iPad/i.test(userAgent)) return "tablet";
      return "desktop";
    };

    const withErrorHandling = async <T>(
      operation: () => Promise<T>,
    ): Promise<T> => {
      isLoading.value = true;
      error.value = null;
      try {
        return await operation();
      } catch (err: any) {
        error.value = err?.message || "An unexpected error occurred";
        throw err;
      } finally {
        isLoading.value = false;
      }
    };

    const fetchOrganization = async (slug: string): Promise<void> => {
      await withErrorHandling(async () => {
        organization.value = await ExternalService.getOrganizationBySlug(slug);
      });
    };

    const fetchCalendar = async (slug: string): Promise<void> => {
      await withErrorHandling(async () => {
        const newCalendar = await ExternalService.getCalendarBySlug(slug);

        const currentSchema = JSON.stringify(calendar.value?.formSteps || []);
        const newSchema = JSON.stringify(newCalendar.formSteps || []);

        if (currentSchema !== newSchema && calendar.value) {
          clearForm();
        }

        calendar.value = newCalendar;

        if (hasPersistedData.value) {
          setTimeout(() => {
            showContinueDialog.value = true;
          }, 100);
        }
      });
    };

    const fetchAvailableSlots = async (
      calendarSlug: string,
      query: AvailableSlotsQuery,
    ): Promise<void> => {
      await withErrorHandling(async () => {
        availableSlots.value = await ExternalService.getAvailableSlots(
          calendarSlug,
          query,
        );
      });
    };

    const submitBooking = async (calendarId: string): Promise<void> => {
      if (!canSubmit.value) {
        throw new Error("Form is not ready for submission");
      }

      await withErrorHandling(async () => {
        const flattenedStepData = Object.values(formData.value.stepData).reduce(
          (acc, stepData) => ({ ...acc, ...stepData }),
          {},
        );

        const payload: CreateAppointmentPayload = {
          start: formData.value.timeSlot!.start,
          end: formData.value.timeSlot!.end,
          attendees: formData.value.attendees,
          formStepsData: flattenedStepData,
          metadata: {
            deviceType: getDeviceType(),
            userAgent: navigator.userAgent,
            source: BookingSource.WEB,
            ulmCode: generateULMCode(),
          },
        };

        bookedAppointment.value = await AppointmentService.create(
          calendarId,
          payload,
        );
        showSuccessDialog.value = true;
        clearForm();
      });
    };

    const setTimeSlot = (slot: TimeSlot | null): void => {
      formData.value.timeSlot = slot;
    };

    const setAttendees = (attendees: Attendee[]): void => {
      formData.value.attendees = [...attendees];
    };

    const updateStepData = (
      stepIndex: number,
      data: Record<string, any>,
    ): void => {
      formData.value.stepData[stepIndex] = {
        ...formData.value.stepData[stepIndex],
        ...data,
      };
    };

    const updateStepValidation = (
      stepIndex: number,
      isValid: boolean,
      errors: Record<string, string> = {},
    ): void => {
      stepValidations.value[stepIndex] = {
        isValid,
        errors,
      };
    };

    const nextStep = (): void => {
      if (currentStep.value < totalSteps.value && isCurrentStepValid.value) {
        currentStep.value++;
      }
    };

    const prevStep = (): void => {
      if (currentStep.value > 1) {
        currentStep.value--;
      }
    };

    const goToStep = (step: number): void => {
      if (step >= 1 && step <= totalSteps.value) {
        if (step > currentStep.value) {
          for (let i = 1; i < step; i++) {
            if (!stepValidations.value[i]?.isValid) return;
          }
        }
        currentStep.value = step;
      }
    };

    const clearForm = (): void => {
      formData.value = createEmptyFormData();
      currentStep.value = 1;
      stepValidations.value = {};
      error.value = null;
      availableSlots.value = [];
    };

    const resetAll = (): void => {
      clearForm();
      availableSlots.value = [];
      showSuccessDialog.value = false;
      showContinueDialog.value = false;
      bookedAppointment.value = null;
      isLoading.value = false;
      error.value = null;
    };

    const continueWithSavedData = (): void => {
      showContinueDialog.value = false;
    };

    const startFresh = (): void => {
      showContinueDialog.value = false;
      clearForm();
    };

    return {
      organization,
      calendar,
      availableSlots,
      formData,
      currentStep,
      stepValidations,
      isLoading,
      error,
      showSuccessDialog,
      showContinueDialog,
      bookedAppointment,

      totalSteps,
      isCurrentStepValid,
      currentStepErrors,
      allStepsValid,
      canSubmit,
      hasPersistedData,

      fetchOrganization,
      fetchCalendar,
      fetchAvailableSlots,
      submitBooking,

      setTimeSlot,
      setAttendees,
      updateStepData,

      updateStepValidation,

      nextStep,
      prevStep,
      goToStep,

      clearForm,
      resetAll,

      continueWithSavedData,
      startFresh,
    };
  },
  {
    persist: {
      pick: ["formData", "currentStep"],
      storage: localStorage,
    },
  },
);
