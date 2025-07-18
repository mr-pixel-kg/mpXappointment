import { defineStore } from "pinia";
import { ref, computed } from "vue";

import ExternalService, {
  AvailableSlotsQuery,
  TimeSlot,
} from "@/services/external.service";
import AppointmentService, {
  Appointment,
  Attendee,
  BookingMetadata,
  CreateAppointmentPayload,
} from "@/services/appointment.service";
import { Organization } from "@/services/organization.service";
import { Calendar } from "@/services/calendar.service";

interface FormData {
  start: string;
  end: string;
  attendees: Attendee[];
  stepData: Record<number, Record<string, any>>;
}

interface StepState {
  isValid: boolean;
  errors: Record<string, string>;
  touched: boolean;
}

export const useExternalStore = defineStore(
  "externalBooking",
  () => {
    const organization = ref<Organization | null>(null);
    const calendar = ref<Calendar | null>(null);
    const slots = ref<TimeSlot[]>([]);
    const bookedAppointment = ref<Appointment | null>(null);

    const formData = ref<FormData>({
      start: "",
      end: "",
      attendees: [],
      stepData: {},
    });

    const currentStep = ref(1);
    const stepStates = ref<Record<number, StepState>>({});
    const isLoading = ref(false);
    const error = ref<string | null>(null);
    const showSuccessDialog = ref(false);

    const totalSteps = computed(() => calendar.value?.formSteps?.length || 0);
    const isCurrentStepValid = computed(
      () => stepStates.value[currentStep.value]?.isValid || false,
    );
    const currentStepErrors = computed(
      () => stepStates.value[currentStep.value]?.errors || {},
    );
    const allStepsValid = computed(() => {
      const states = Object.values(stepStates.value);
      return states.length > 0 && states.every((step) => step.isValid);
    });
    const areAllStepsValid = computed(() => {
      if (!formData.value.start) return false;
      if (!formData.value.end) return false;
      if (formData.value.attendees.length === 0) return false;

      if (!areAllStepsValid.value) return false;

      return true;
    });
    const isReadyToSubmit = computed(
      () =>
        !!formData.value.start &&
        !!formData.value.end &&
        formData.value.attendees.length > 0 &&
        areAllStepsValid.value,
    );

    const getDeviceType = () =>
      /Mobi|Android/i.test(navigator.userAgent)
        ? "mobile"
        : /Tablet|iPad/i.test(navigator.userAgent)
          ? "tablet"
          : "desktop";

    const buildMetadata = (): BookingMetadata => ({
      deviceType: getDeviceType(),
      userAgent: navigator.userAgent,
      source: "web",
      ulmCode: `ULM-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
    });

    const withLoader = async (
      fn: () => Promise<void>,
      customError = "An unexpected error occurred.",
    ) => {
      isLoading.value = true;
      error.value = null;
      try {
        await fn();
      } catch (err: any) {
        error.value = err?.message || customError;
        throw err;
      } finally {
        isLoading.value = false;
      }
    };

    // Actions
    const fetchOrganization = (slug: string) =>
      withLoader(async () => {
        organization.value = await ExternalService.getOrganizationBySlug(slug);
      });

    const fetchCalendar = (slug: string) =>
      withLoader(async () => {
        const newCalendar = await ExternalService.getCalendarBySlug(slug);
        const newSchema = JSON.stringify(newCalendar.formSteps || []);

        const oldSchema = JSON.stringify(calendar.value?.formSteps || []);

        if (newSchema !== oldSchema) {
          resetForm();
        }

        calendar.value = newCalendar;
      });

    const fetchAvailableSlots = (slug: string, query: AvailableSlotsQuery) =>
      withLoader(async () => {
        slots.value = await ExternalService.getAvailableSlots(slug, query);
      });

    const submitBooking = (calendarId: string) => {
      return withLoader(async () => {
        const flattenedStepData = Object.values(formData.value.stepData).reduce(
          (acc, step) => ({ ...acc, ...step }),
          {},
        );

        const payload: CreateAppointmentPayload = {
          start: formData.value.start,
          end: formData.value.end,
          attendees: formData.value.attendees,
          metadata: buildMetadata(),
          formStepsData: flattenedStepData,
        };

        bookedAppointment.value = await AppointmentService.create(
          calendarId,
          payload,
        );
        showSuccessDialog.value = true;
      }, "Booking failed.");
    };

    // Navigation
    const nextStep = () => {
      if (isCurrentStepValid.value && currentStep.value < totalSteps.value)
        currentStep.value++;
    };

    const prevStep = () => {
      if (currentStep.value > 1) currentStep.value--;
    };

    const goToStep = (step: number) => {
      if (step >= 1 && step <= totalSteps.value) currentStep.value = step;
    };

    // mutations
    const updateFormData = (updates: Partial<FormData>) => {
      Object.assign(formData.value, updates);
    };

    const updateStepData = (stepIndex: number, data: Record<string, any>) => {
      formData.value.stepData[stepIndex] = {
        ...formData.value.stepData[stepIndex],
        ...data,
      };
    };

    const setTimeSlot = (start: string, end: string) =>
      updateFormData({ start, end });
    const setAttendees = (attendees: Attendee[]) =>
      updateFormData({ attendees });

    const updateStepValidation = (
      stepIndex: number,
      isValid: boolean,
      errors: Record<string, string> = {},
    ) => {
      stepStates.value[stepIndex] = {
        isValid,
        errors,
        touched: true,
      };
    };
    const hasSavedFormData = computed(() => {
      return (
        !!formData.value.start ||
        Object.keys(formData.value.stepData).length > 0
      );
    });
    const markStepTouched = (stepIndex: number) => {
      if (stepStates.value[stepIndex])
        stepStates.value[stepIndex].touched = true;
    };

    const resetForm = () => {
      formData.value = { start: "", end: "", attendees: [], stepData: {} };
      currentStep.value = 1;
      stepStates.value = {};
      showSuccessDialog.value = false;
      bookedAppointment.value = null;
      error.value = null;
    };

    const resetAll = () => {
      resetForm();
      organization.value = null;
      calendar.value = null;
      slots.value = [];
      isLoading.value = false;
    };

    return {
      // states
      organization,
      calendar,
      slots,
      bookedAppointment,
      formData,
      currentStep,
      stepStates,
      isLoading,
      error,
      showSuccessDialog,

      // ccomputed
      totalSteps,
      allStepsValid,
      hasSavedFormData,
      isCurrentStepValid,
      currentStepErrors,
      areAllStepsValid,
      isReadyToSubmit,

      // Actions
      fetchOrganization,
      fetchCalendar,
      fetchAvailableSlots,
      submitBooking,
      nextStep,
      prevStep,
      goToStep,
      updateFormData,
      updateStepData,
      setTimeSlot,
      setAttendees,
      updateStepValidation,
      markStepTouched,
      resetForm,
      resetAll,
    };
  },
  {
    persist: {
      pick: [
        "formData",
        "currentStep",
        "stepStates",
        "showSuccessDialog",
        "calendar",
      ],
      storage: localStorage,
    },
  },
);
