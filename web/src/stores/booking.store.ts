import { defineStore } from "pinia";
import { ref, computed } from "vue";

import type { Organization } from "@/services/organization.service";
import ExternalService, {
  type ExternalCalendar,
  type BookingRequestDto,
} from "@/services/external.service";
import type { Form } from "@/services/forms.service";
function generateClientId(): string {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `WEB-${timestamp}-${random}`;
}

function getDeviceType(): string {
  const userAgent = navigator.userAgent;
  if (/Mobi|Android/i.test(userAgent)) return "mobile";
  if (/Tablet|iPad/i.test(userAgent)) return "tablet";
  return "desktop";
}

export const useBookingStore = defineStore(
  "booking",
  () => {
    const formData = ref<any[]>([]);
    const currentStepIndex = ref<number>(0);

    const organization = ref<Organization | null>(null);
    const calendar = ref<ExternalCalendar | null>(null);
    const form = ref<Form | null>(null);
    const isLoadingCalendar = ref<boolean>(false);
    const isSubmitting = ref<boolean>(false);
    const error = ref<string | null>(null);
    const showSuccessDialog = ref<boolean>(false);
    const showContinueDialog = ref<boolean>(false);
    const bookingResult = ref<any>(null);
    const successMessage = ref<string | null>(null);
    const timeSlot = ref<{ start: string; end: string } | null>(null);

    const totalSteps = computed(() => form.value?.steps?.length || 0);
    const hasPersistedData = computed(
      () => formData.value.length > 0 || currentStepIndex.value > 0,
    );
    const canSubmit = computed(
      () => formData.value.length > 0 && !isSubmitting.value,
    );
    const isLoading = computed(
      () => isLoadingCalendar.value || isSubmitting.value,
    );

    const updateField = (stepIndex: number, fieldName: string, value: any) => {
      while (formData.value.length <= stepIndex) {
        formData.value.push({});
      }
      if (!formData.value[stepIndex]) {
        formData.value[stepIndex] = {};
      }
      formData.value[stepIndex][fieldName] = value;
    };

    const setFormData = (stepKey: string | number, data: any) => {
      const stepIndex =
        typeof stepKey === "string" ? parseInt(stepKey, 10) : stepKey;
      while (formData.value.length <= stepIndex) {
        formData.value.push({});
      }
      formData.value[stepIndex] = data;
    };

    const setCurrentStep = (index: number) => {
      if (index >= 0 && index < totalSteps.value) {
        currentStepIndex.value = index;
      }
    };
    const nextStep = () => {
      if (currentStepIndex.value < totalSteps.value - 1)
        currentStepIndex.value++;
    };
    const prevStep = () => {
      if (currentStepIndex.value > 0) currentStepIndex.value--;
    };

    const fetchOrganization = async (slug: string) => {
      try {
        organization.value = await ExternalService.getOrganizationBySlug(slug);
      } catch (err: any) {
        error.value = err?.message || "Failed to load organization";
        throw err;
      }
    };

    const fetchCalendar = async (
      organizationSlug: string,
      calendarSlug: string,
    ) => {
      isLoadingCalendar.value = true;
      error.value = null;
      try {
        const cal = await ExternalService.getCalendarBySlug(
          organizationSlug,
          calendarSlug,
        );
        calendar.value = cal;
        form.value = cal.form || null;

        if (form.value) {
          initializeFormData();
        }

        if (hasPersistedData.value) {
          showContinueDialog.value = true;
        }
      } catch (err: any) {
        error.value = err?.message || "Failed to load calendar";
        throw err;
      } finally {
        isLoadingCalendar.value = false;
      }
    };

    const submitBooking = async (
      organizationSlug: string,
      calendarSlug: string,
    ) => {
      if (!canSubmit.value) throw new Error("Form is not ready for submission");

      isSubmitting.value = true;
      error.value = null;
      try {
        const bookingRequest: BookingRequestDto = {
          formSubmission: {
            data: formData.value,
            metadata: {
              submittedAt: new Date().toISOString(),
              clientId: generateClientId(),
              deviceType: getDeviceType(),
              userAgent: navigator.userAgent,
              source: "web",
            },
          },
        };

        const response = await ExternalService.createBooking(
          organizationSlug,
          calendarSlug,
          bookingRequest,
        );
        if (response.success) {
          bookingResult.value = response.data || response;
          successMessage.value = response.message || "Booking successful!";
          showSuccessDialog.value = true;
        } else {
          throw new Error(response.errors?.join(", ") || "Booking failed");
        }
      } catch (err: any) {
        error.value = err?.message || "Failed to submit booking";
        throw err;
      } finally {
        isSubmitting.value = false;
      }
    };

    const resetAll = () => {
      formData.value = [];
      currentStepIndex.value = 0;
      error.value = null;
      showContinueDialog.value = false;
      showSuccessDialog.value = false;
      bookingResult.value = null;
      successMessage.value = null;
      timeSlot.value = null;
    };

    const continueWithSavedData = () => {
      showContinueDialog.value = false;
    };

    const startFresh = () => {
      resetAll();
      if (form.value) {
        initializeFormData();
      }
    };

    const initializeFormData = () => {
      if (!form.value?.steps) return;

      form.value.steps.forEach((step, stepIndex) => {
        if (!step.fields) return;

        step.fields.forEach((field) => {
          const currentValue = formData.value[stepIndex]?.[field.name];
          if (
            (currentValue === undefined || currentValue === null) &&
            field.defaultValue !== undefined &&
            field.defaultValue !== null
          ) {
            updateField(stepIndex, field.name, field.defaultValue);
          }
        });
      });
    };

    return {
      organization,
      calendar,
      form,
      formData,
      currentStepIndex,
      isLoadingCalendar,
      isSubmitting,
      error,
      showSuccessDialog,
      showContinueDialog,
      bookingResult,
      successMessage,
      timeSlot,

      // Computed
      totalSteps,
      hasPersistedData,
      canSubmit,
      isLoading,

      // Methods
      updateField,
      setFormData,
      setCurrentStep,
      nextStep,
      prevStep,
      fetchOrganization,
      fetchCalendar,
      submitBooking,
      resetAll,
      continueWithSavedData,
      startFresh,
      initializeFormData,
    };
  },
  {
    persist: {
      pick: ["formData", "currentStepIndex"],
      storage: localStorage,
    },
  },
);
