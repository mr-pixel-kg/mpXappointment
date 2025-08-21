import { defineStore } from "pinia";
import { ref, computed } from "vue";

import type { Organization } from "@/services/organization.service";
import type { TimeSlot } from "@/services/external.service";
import type {
  Attendee,
  CreateAppointmentPayload,
  Appointment,
} from "@/services/appointment.service";
import ExternalService, {
  type AvailableSlotsQuery,
  type ExternalCalendar,
  type BookingRequestDto,
  type FormSubmissionDto,
  type BookingResponseDto,
} from "@/services/external.service";
import AppointmentService, {
  BookingSource,
} from "@/services/appointment.service";
import type { FormDefinition } from "@/services/forms.service";

interface BookingFormData {
  timeSlot: TimeSlot | null;
  attendees: Attendee[];
  formSubmissionData: Record<string, any>;
}

interface StepValidation {
  isValid: boolean;
  errors: Record<string, string>;
}

function createEmptyFormData(): BookingFormData {
  return {
    timeSlot: null,
    attendees: [],
    formSubmissionData: {},
  };
}

export const useBookingStore = defineStore(
  "booking",
  () => {
    const organization = ref<Organization | null>(null);
    const calendar = ref<ExternalCalendar | null>(null);
    const availableSlots = ref<TimeSlot[]>([]);
    const formData = ref<BookingFormData>(createEmptyFormData());
    const currentStep = ref(1);
    const stepValidations = ref<Record<number, StepValidation>>({});
    const isLoading = ref(false);
    const error = ref<string | null>(null);
    const showSuccessDialog = ref(false);
    const showContinueDialog = ref(false);
    const bookedAppointment = ref<Appointment | null>(null);

    const formDefinition = ref<FormDefinition | null>(null);
    const totalSteps = computed(() => formDefinition.value?.steps.length || 0);
    const isCurrentStepValid = computed(() => {
      const currentStepValidation = stepValidations.value[currentStep.value];
      if (currentStepValidation === undefined) {
        const currentStepDef =
          formDefinition.value?.steps[currentStep.value - 1];
        if (currentStepDef?.fields) {
          const hasRequiredFields = currentStepDef.fields.some(
            (field) =>
              field.required ||
              field.validation?.some((rule) => rule.rule === "required"),
          );
          return !hasRequiredFields;
        }
        return true;
      }
      return currentStepValidation.isValid;
    });
    const currentStepErrors = computed(
      () => stepValidations.value[currentStep.value]?.errors || {},
    );
    const allStepsValid = computed(() => {
      if (totalSteps.value === 0) return true;
      for (let i = 1; i <= totalSteps.value; i++) {
        if (!stepValidations.value[i]?.isValid) return false;
      }
      return true;
    });
    const canSubmit = computed(() => {
      return (
        formData.value.timeSlot &&
        allStepsValid.value &&
        Object.keys(formData.value.formSubmissionData).length > 0
      );
    });

    const hasPersistedData = computed(() => {
      return !!(
        formData.value.timeSlot ||
        formData.value.attendees.length > 0 ||
        Object.values(formData.value.formSubmissionData || {}).some(
          (value) => value !== null && value !== undefined && value !== "",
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

        const currentFormId = formDefinition.value?.formId;
        const newFormId = newCalendar.formDefinition?.formId;

        if (currentFormId !== newFormId && calendar.value) {
          clearForm();
        }

        calendar.value = newCalendar;

        if (newCalendar.formDefinition) {
          formDefinition.value = newCalendar.formDefinition;
        } else {
          formDefinition.value = null;
        }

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

    const submitBooking = async (calendarSlug: string): Promise<void> => {
      if (!canSubmit.value) {
        throw new Error("Form is not ready for submission");
      }

      if (!formDefinition.value?.formId) {
        throw new Error("No form definition available for booking");
      }

      await withErrorHandling(async () => {
        const formSubmission: FormSubmissionDto = {
          formId: formDefinition.value!.formId,
          values: { ...formData.value.formSubmissionData },
          meta: {
            submittedAt: new Date().toISOString(),
            clientId: generateULMCode(),
            deviceType: getDeviceType(),
            userAgent: navigator.userAgent,
            source: BookingSource.WEB,
          },
        };

        const bookingRequest: BookingRequestDto = {
          formSubmission,
          appointmentStart: formData.value.timeSlot!.start,
          appointmentEnd: formData.value.timeSlot!.end,
        };

        const response: BookingResponseDto = await ExternalService.createBooking(
          calendarSlug,
          bookingRequest,
        );

        if (response.success) {
          bookedAppointment.value = {
            id: response.appointmentId || "",
            calendarId: calendar.value?.id,
            start: formData.value.timeSlot!.start,
            end: formData.value.timeSlot!.end,
            status: response.confirmationRequired ? "pending" : "confirmed",
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
          showSuccessDialog.value = true;
          clearForm();
        } else {
          const errorMessage = response.errors?.join(", ") || "Booking failed";
          throw new Error(errorMessage);
        }
      });
    };

    const setTimeSlot = (slot: TimeSlot | null): void => {
      formData.value.timeSlot = slot;
    };

    const setAttendees = (attendees: Attendee[]): void => {
      formData.value.attendees = [...attendees];
    };

    const updateFormData = (data: Record<string, any>): void => {
      formData.value.formSubmissionData = {
        ...formData.value.formSubmissionData,
        ...data,
      };
    };

    const updateStepData = (
      stepIndex: number,
      data: Record<string, any>,
    ): void => {
      updateFormData(data);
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
      formDefinition,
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
      updateFormData,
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
