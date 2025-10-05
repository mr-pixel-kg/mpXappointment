import { defineStore } from "pinia";
import { ref, computed, readonly } from "vue";
import { useRoute } from "vue-router";

import formsService, {
  Form,
  FormStep,
  FormField,
  FieldType,
  StepTemplateType,
  CreateFormDto,
  TemplateInfo,
  FormSettings,
} from "@/services/forms.service";

export const useFormBuilderStore = defineStore("form-builder", () => {
  const route = useRoute();

  // State
  const form = ref<Form | null>(null);
  const originalForm = ref<Form | null>(null);
  const templates = ref<TemplateInfo[]>([]);
  const loading = ref(false);
  const saving = ref(false);
  const error = ref("");
  const selectedStepIndex = ref<number | null>(null);
  const selectedFieldIndex = ref<number | null>(null);
  const validationErrors = ref<string[]>([]);

  // Computed
  const hasChanges = computed(() => {
    if (!form.value || !originalForm.value) return false;
    return JSON.stringify(form.value) !== JSON.stringify(originalForm.value);
  });

  const orgId = computed(() => route.params.orgId as string);
  const formId = computed(() => route.params.formId as string);

  const currentStep = computed(() => {
    if (
      selectedStepIndex.value !== null &&
      form.value?.steps[selectedStepIndex.value]
    ) {
      return form.value.steps[selectedStepIndex.value];
    }
    return null;
  });

  const currentField = computed(() => {
    if (
      selectedStepIndex.value !== null &&
      selectedFieldIndex.value !== null &&
      currentStep.value?.fields?.[selectedFieldIndex.value]
    ) {
      return currentStep.value.fields[selectedFieldIndex.value];
    }
    return null;
  });

  const totalFields = computed(() => {
    if (!form.value) return 0;
    return form.value.steps.reduce(
      (sum, step) => sum + (step.fields?.length || 0),
      0,
    );
  });

  const templateSteps = computed(() => {
    if (!form.value) return [];
    return form.value.steps.filter((step) => step.template);
  });

  const customSteps = computed(() => {
    if (!form.value) return [];
    return form.value.steps.filter((step) => !step.template);
  });

  // Computed for draggable steps that allows modification
  const draggableSteps = computed({
    get: () => form.value?.steps || [],
    set: (newSteps) => {
      if (form.value) {
        form.value.steps = newSteps;
      }
    },
  });

  // Actions
  async function loadTemplates() {
    try {
      templates.value = await formsService.getTemplates();
    } catch (err: any) {
      console.error("Failed to load templates:", err);
    }
  }

  async function loadForm(loadFormId?: string) {
    const targetFormId = loadFormId || formId.value;
    if (!targetFormId || !orgId.value) return;

    loading.value = true;
    error.value = "";
    try {
      const loadedForm = await formsService.getById(orgId.value, targetFormId);
      form.value = loadedForm;
      originalForm.value = JSON.parse(JSON.stringify(loadedForm));
      validationErrors.value = [];
    } catch (err: any) {
      error.value = "Failed to load form";
      console.error(err);
    } finally {
      loading.value = false;
    }
  }

  async function createForm(formData: CreateFormDto) {
    if (!orgId.value) return null;

    loading.value = true;
    error.value = "";
    try {
      const newForm = await formsService.create(orgId.value, formData);
      form.value = newForm;
      originalForm.value = JSON.parse(JSON.stringify(newForm));
      return newForm;
    } catch (err: any) {
      error.value = "Failed to create form";
      console.error(err);
      throw err;
    } finally {
      loading.value = false;
    }
  }

  async function saveForm() {
    if (!form.value || !orgId.value) return;

    const validation = formsService.validateForm(
      formsService.formToDto(form.value),
    );
    if (!validation.isValid) {
      validationErrors.value = validation.errors;
      throw new Error("Form validation failed");
    }

    saving.value = true;
    error.value = "";
    validationErrors.value = [];
    try {
      const updateData = formsService.formToDto(form.value);

      const updatedForm = await formsService.update(
        orgId.value,
        form.value.id,
        updateData,
      );
      form.value = updatedForm;
      originalForm.value = JSON.parse(JSON.stringify(updatedForm));
    } catch (err: any) {
      error.value = "Failed to save form";
      console.error(err);
      throw err;
    } finally {
      saving.value = false;
    }
  }

  async function publishForm() {
    if (!form.value || !orgId.value) return;

    try {
      const publishedForm = await formsService.publish(
        orgId.value,
        form.value.id,
      );
      form.value = publishedForm;
      originalForm.value = JSON.parse(JSON.stringify(publishedForm));
    } catch (err: any) {
      error.value = "Failed to publish form";
      throw err;
    }
  }

  async function unpublishForm() {
    if (!form.value || !orgId.value) return;

    try {
      const unpublishedForm = await formsService.unpublish(
        orgId.value,
        form.value.id,
      );
      form.value = unpublishedForm;
      originalForm.value = JSON.parse(JSON.stringify(unpublishedForm));
    } catch (err: any) {
      error.value = "Failed to unpublish form";
      throw err;
    }
  }

  // Form manipulation
  function updateForm(updates: Partial<Form>) {
    if (form.value) {
      form.value = { ...form.value, ...updates };
    }
  }

  function updateFormName(name: string) {
    updateForm({ name });
  }

  function updateFormDescription(description: string) {
    updateForm({ description });
  }

  function updateFormSettings(settings: FormSettings) {
    updateForm({ settings });
  }

  function updateFormTags(tags: string[]) {
    updateForm({ tags });
  }

  function toggleFormActive() {
    if (form.value) {
      updateForm({ isActive: !form.value.isActive });
    }
  }

  // Step manipulation
  function addStep(template?: StepTemplateType) {
    if (!form.value) return;

    const stepId = crypto.randomUUID();
    const stepOrder = form.value.steps.length;
    let newStep: FormStep;

    if (template) {
      const templateInfo = templates.value.find((t) => t.id === template);
      newStep = {
        id: stepId,
        formId: form.value.id,
        stepOrder,
        title: templateInfo?.name || formsService.getTemplateLabel(template),
        template,
        config: templateInfo?.defaultConfig || {},
        fields: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
    } else {
      newStep = {
        id: stepId,
        formId: form.value.id,
        stepOrder,
        title: `Step ${form.value.steps.length + 1}`,
        fields: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
    }

    form.value.steps.push(newStep);
    selectedStepIndex.value = form.value.steps.length - 1;
  }

  function removeStep(index: number) {
    if (!form.value || index < 0 || index >= form.value.steps.length) return;

    form.value.steps.splice(index, 1);

    // Update step orders
    form.value.steps.forEach((step, i) => {
      step.stepOrder = i;
    });

    if (selectedStepIndex.value === index) {
      selectedStepIndex.value = null;
      selectedFieldIndex.value = null;
    } else if (
      selectedStepIndex.value !== null &&
      selectedStepIndex.value > index
    ) {
      selectedStepIndex.value--;
    }
  }

  function updateStep(index: number, updates: Partial<FormStep>) {
    if (!form.value || index < 0 || index >= form.value.steps.length) return;

    form.value.steps[index] = {
      ...form.value.steps[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
  }

  function updateStepTitle(index: number, title: string) {
    updateStep(index, { title });
  }

  function updateStepDescription(index: number, description: string) {
    updateStep(index, { description });
  }

  function updateStepTemplate(
    index: number,
    template?: StepTemplateType,
    config?: Record<string, any>,
  ) {
    if (template) {
      const templateInfo = templates.value.find((t) => t.id === template);
      updateStep(index, {
        template,
        config: config || templateInfo?.defaultConfig || {},
        fields: [], // Clear fields when switching to template
      });
    } else {
      updateStep(index, {
        template: undefined,
        config: undefined,
        fields: [], // Initialize empty fields for custom step
      });
    }
  }

  function updateStepConfig(index: number, config: Record<string, any>) {
    updateStep(index, { config });
  }

  // Field manipulation
  function addField(stepIndex: number, fieldType: FieldType = FieldType.TEXT) {
    if (!form.value || stepIndex < 0 || stepIndex >= form.value.steps.length)
      return;

    const step = form.value.steps[stepIndex];
    if (step.template) return; // Can't add fields to template steps

    if (!step.fields) step.fields = [];

    const fieldId = crypto.randomUUID();
    const fieldName = `field_${Date.now()}`;
    const label = `New ${formsService.getFieldTypeLabel(fieldType)} Field`;

    const newField: FormField = {
      id: fieldId,
      stepId: step.id,
      fieldOrder: step.fields.length,
      name: fieldName,
      label,
      description: '',
      type: fieldType,
      required: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    step.fields.push(newField);
    selectedStepIndex.value = stepIndex;
    selectedFieldIndex.value = step.fields.length - 1;
  }

  function removeField(stepIndex: number, fieldIndex: number) {
    if (!form.value || stepIndex < 0 || stepIndex >= form.value.steps.length)
      return;

    const step = form.value.steps[stepIndex];
    if (!step.fields || fieldIndex < 0 || fieldIndex >= step.fields.length)
      return;

    step.fields.splice(fieldIndex, 1);

    // Update field orders
    step.fields.forEach((field, i) => {
      field.fieldOrder = i;
    });

    if (
      selectedStepIndex.value === stepIndex &&
      selectedFieldIndex.value === fieldIndex
    ) {
      selectedFieldIndex.value = null;
    } else if (
      selectedStepIndex.value === stepIndex &&
      selectedFieldIndex.value !== null &&
      selectedFieldIndex.value > fieldIndex
    ) {
      selectedFieldIndex.value--;
    }
  }

  function updateField(
    stepIndex: number,
    fieldIndex: number,
    updates: Partial<FormField>,
  ) {
    if (!form.value || stepIndex < 0 || stepIndex >= form.value.steps.length)
      return;

    const step = form.value.steps[stepIndex];
    if (!step.fields || fieldIndex < 0 || fieldIndex >= step.fields.length)
      return;

    step.fields[fieldIndex] = {
      ...step.fields[fieldIndex],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
  }

  // Selection
  function selectStep(index: number) {
    selectedStepIndex.value = index;
    selectedFieldIndex.value = null;
  }

  function selectField(stepIndex: number, fieldIndex: number) {
    selectedStepIndex.value = stepIndex;
    selectedFieldIndex.value = fieldIndex;
  }

  function clearSelection() {
    selectedStepIndex.value = null;
    selectedFieldIndex.value = null;
  }

  // Utilities
  function resetForm() {
    form.value = null;
    originalForm.value = null;
    selectedStepIndex.value = null;
    selectedFieldIndex.value = null;
    validationErrors.value = [];
    error.value = "";
  }

  return {
    // State
    form,
    originalForm: readonly(originalForm),
    templates: readonly(templates),
    loading: readonly(loading),
    saving: readonly(saving),
    error: readonly(error),
    selectedStepIndex: readonly(selectedStepIndex),
    selectedFieldIndex: readonly(selectedFieldIndex),
    validationErrors: readonly(validationErrors),

    // Computed
    hasChanges,
    orgId,
    formId,
    currentStep,
    currentField,
    totalFields,
    templateSteps,
    customSteps,
    draggableSteps,

    // Actions
    loadTemplates,
    loadForm,
    createForm,
    saveForm,
    publishForm,
    unpublishForm,
    resetForm,

    // Form manipulation
    updateForm,
    updateFormName,
    updateFormDescription,
    updateFormSettings,
    updateFormTags,
    toggleFormActive,

    // Step manipulation
    addStep,
    removeStep,
    updateStep,
    updateStepTitle,
    updateStepDescription,
    updateStepTemplate,
    updateStepConfig,

    // Field manipulation
    addField,
    removeField,
    updateField,

    // Selection
    selectStep,
    selectField,
    clearSelection,
  };
});
