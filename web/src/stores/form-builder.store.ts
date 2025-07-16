import { ref, computed } from "vue";

import calendarService, {
  CommonFormStepName,
  FormStep,
  CalendarFormField,
  UpdateFormStepsPayload,
  FormFieldType,
} from "@/services/calendar.service";

export function useFormBuilder(organizationId: string, calendarId: string) {
  const steps = ref<FormStep[]>([]);
  const selectedCommonStep = ref<string | undefined>(undefined);
  const saving = ref(false);
  const originalSchema = ref<FormStep[]>([]);

  const hasChanges = computed(() => {
    return JSON.stringify(steps.value) !== JSON.stringify(originalSchema.value);
  });

  const loadSchema = async () => {
    try {
      const data = await calendarService.getById(organizationId, calendarId);
      const schema = data?.formSteps || [];

      steps.value = schema.map((step: FormStep) => ({
        stepName: step.stepName || "",
        title: step.title || "",
        description: step.description || "",
        fields: (step.fields || []).map((field: any) => ({
          name: field.name || "",
          label: field.label || "",
          type: field.type || FormFieldType.TEXT,
          settings: field.settings,
          validation: field.validation || {},
        })),
      }));

      originalSchema.value = JSON.parse(JSON.stringify(steps.value));
    } catch (error) {
      console.error("Failed to load schema:", error);
      throw error;
    }
  };

  const saveSchema = async () => {
    saving.value = true;

    try {
      const payload: UpdateFormStepsPayload = {
        formSteps: steps.value.map((step) => ({
          stepName: step.stepName,
          title: step.title,
          description: step.description,
          fields: step.fields.map((field) => ({
            name: field.name,
            label: field.label,
            type: field.type,
            settings: field.settings,
            validation: field.validation || {},
          })),
        })),
      };

      await calendarService.updateFormSteps(
        organizationId,
        calendarId,
        payload,
      );

      originalSchema.value = JSON.parse(JSON.stringify(steps.value));
    } catch (error) {
      console.error("Failed to save schema:", error);
      throw error;
    } finally {
      saving.value = false;
    }
  };

  const addCommonStep = () => {
    if (!selectedCommonStep.value) return;

    const newStep: FormStep = {
      stepName: selectedCommonStep.value as CommonFormStepName,
      title: "",
      description: "",
      fields: getDefaultFieldsForCommonStep(
        selectedCommonStep.value as CommonFormStepName,
      ),
    };

    steps.value.push(newStep);
    selectedCommonStep.value = undefined;
  };

  const addCustomStep = () => {
    const newStep: FormStep = {
      stepName: `Step ${steps.value.length + 1}`,
      title: "",
      description: "",
      fields: [],
    };

    steps.value.push(newStep);
  };

  const updateStep = (index: number, updatedStep: FormStep) => {
    if (index >= 0 && index < steps.value.length) {
      steps.value[index] = { ...updatedStep };
    }
  };

  const removeStep = (index: number) => {
    if (index >= 0 && index < steps.value.length) {
      steps.value.splice(index, 1);
    }
  };

  const moveStep = (index: number, direction: "up" | "down") => {
    const newIndex = direction === "up" ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= steps.value.length) return;

    const [movedStep] = steps.value.splice(index, 1);
    steps.value.splice(newIndex, 0, movedStep);
  };

  const duplicateStep = (index: number) => {
    if (index >= 0 && index < steps.value.length) {
      const originalStep = steps.value[index];
      const duplicatedStep: FormStep = {
        stepName: `${originalStep.stepName} (Copy)`,
        title: originalStep.title || "",
        description: originalStep.description || "",
        fields: originalStep.fields.map((field) => ({ ...field })),
      };

      steps.value.splice(index + 1, 0, duplicatedStep);
    }
  };

  const getDefaultFieldsForCommonStep = (
    stepName: CommonFormStepName,
  ): CalendarFormField[] => {
    switch (stepName) {
      case CommonFormStepName.PersonalInformation:
        return [
          {
            name: "firstName",
            label: "First Name",
            type: FormFieldType.TEXT,
            settings: {},
            validation: { required: true },
          },
          {
            name: "lastName",
            label: "Last Name",
            type: FormFieldType.TEXT,
            validation: {},
            settings: {},
          },
          {
            name: "email",
            label: "Email Address",
            type: FormFieldType.EMAIL,
            settings: {},
            validation: { required: true },
          },
          {
            name: "phone",
            label: "Phone Number",
            type: FormFieldType.TEXT,
            settings: {},
            validation: {},
          },
        ];
      case CommonFormStepName.DateTimePicker:
        return [
          {
            name: "selectedDateTime",
            label: "Select Date & Time",
            type: FormFieldType.DATE,
            settings: {},
            validation: { required: true },
          },
        ];
      default:
        return [];
    }
  };
  return {
    steps,
    selectedCommonStep,
    saving,
    hasChanges,
    loadSchema,
    saveSchema,
    addCommonStep,
    addCustomStep,
    updateStep,
    removeStep,
    moveStep,
    duplicateStep,
  };
}
