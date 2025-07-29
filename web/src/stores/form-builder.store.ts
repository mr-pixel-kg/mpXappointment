import { defineStore } from "pinia";
import { ref, computed } from "vue";
import { useRoute } from "vue-router";

import calendarService, {
  FormStep,
  CalendarFormField,
  FormFieldType,
  CommonFormStepName,
} from "@/services/calendar.service";
import { getDefaultFieldsForCommonStep } from "@/components/modules/calendar/details/form-builder/common-form-fields.ts";

export const useFormStore = defineStore("form", () => {
  const route = useRoute();

  const steps = ref<FormStep[]>([]);
  const loading = ref(false);
  const saving = ref(false);
  const error = ref("");
  const originalSteps = ref<FormStep[]>([]);

  const hasChanges = computed(
    () => JSON.stringify(steps.value) !== JSON.stringify(originalSteps.value),
  );

  const orgId = computed(() => route.params.orgId as string);
  const calendarId = computed(() => route.params.calendarId as string);

  async function loadForm() {
    loading.value = true;
    error.value = "";

    try {
      const calendar = await calendarService.getById(
        orgId.value,
        calendarId.value,
      );
      steps.value = calendar.formSteps || [];
      originalSteps.value = JSON.parse(
        JSON.stringify(calendar.formSteps || []),
      );
    } catch (err) {
      error.value = "Failed to load form";
      console.error(err);
    } finally {
      loading.value = false;
    }
  }

  async function saveForm() {
    saving.value = true;
    error.value = "";

    try {
      await calendarService.updateFormSteps(orgId.value, calendarId.value, {
        formSteps: steps.value,
      });

      originalSteps.value = JSON.parse(JSON.stringify(steps.value));
    } catch (err) {
      error.value = "Failed to save form";
      console.error(err);
      throw err;
    } finally {
      saving.value = false;
    }
  }

  function addStep(type?: CommonFormStepName) {
    const newStep: FormStep = {
      stepName: type || `Step ${steps.value.length + 1}`,
      title: "",
      description: "",
      fields: type ? getDefaultFieldsForCommonStep(type) : [],
    };
    steps.value.push(newStep);
  }

  function removeStep(index: number) {
    steps.value.splice(index, 1);
  }

  function moveStep(from: number, to: number) {
    if (to < 0 || to >= steps.value.length) return;
    const step = steps.value.splice(from, 1)[0];
    steps.value.splice(to, 0, step);
  }

  function updateStep(index: number, step: FormStep) {
    steps.value[index] = step;
  }

  function addField(stepIndex: number) {
    const newField: CalendarFormField = {
      name: "",
      label: "",
      type: FormFieldType.TEXT,
      settings: {},
      validation: {},
    };
    if (steps.value[stepIndex]) {
      const updatedFields = [...steps.value[stepIndex].fields, newField];
      steps.value[stepIndex] = {
        ...steps.value[stepIndex],
        fields: updatedFields,
      };
    }
  }

  function removeField(stepIndex: number, fieldIndex: number) {
    if (steps.value[stepIndex]) {
      const updatedFields = [...steps.value[stepIndex].fields];
      updatedFields.splice(fieldIndex, 1);
      steps.value[stepIndex] = {
        ...steps.value[stepIndex],
        fields: updatedFields,
      };
    }
  }

  function updateField(
    stepIndex: number,
    fieldIndex: number,
    field: CalendarFormField,
  ) {
    if (steps.value[stepIndex] && steps.value[stepIndex].fields[fieldIndex]) {
      const updatedFields = [...steps.value[stepIndex].fields];
      updatedFields[fieldIndex] = field;
      steps.value[stepIndex] = {
        ...steps.value[stepIndex],
        fields: updatedFields,
      };
    }
  }

  function updateStepName(stepIndex: number, name: string) {
    if (steps.value[stepIndex]) {
      steps.value[stepIndex] = { ...steps.value[stepIndex], stepName: name };
    }
  }

  function updateStepTitle(stepIndex: number, title: string) {
    if (steps.value[stepIndex]) {
      steps.value[stepIndex] = { ...steps.value[stepIndex], title };
    }
  }

  function updateStepDescription(stepIndex: number, description: string) {
    if (steps.value[stepIndex]) {
      steps.value[stepIndex] = { ...steps.value[stepIndex], description };
    }
  }

  return {
    steps,
    loading,
    saving,
    error,
    hasChanges,
    loadForm,
    saveForm,
    addStep,
    removeStep,
    moveStep,
    updateStep,
    addField,
    removeField,
    updateField,
    updateStepName,
    updateStepTitle,
    updateStepDescription,
  };
});
