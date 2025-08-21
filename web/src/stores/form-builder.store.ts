import { defineStore } from "pinia";
import { ref, computed, readonly } from "vue";
import { useRoute } from "vue-router";

import formsService, {
  Form,
  FormDefinition,
  Step,
  Field,
  FieldType,
  StepType,
  FormTemplate,
  ValueSource,
  CreateFormRequest,
  UpdateFormRequest,
  DuplicateFormRequest,
  TemplateConfig,
} from "@/services/forms.service";

export const useFormBuilderStore = defineStore("form-builder", () => {
  const route = useRoute();

  const form = ref<Form | null>(null);
  const formDefinition = ref<FormDefinition | null>(null);
  const originalFormDefinition = ref<FormDefinition | null>(null);
  const loading = ref(false);
  const saving = ref(false);
  const error = ref("");
  const selectedStepIndex = ref<number | null>(null);
  const selectedFieldIndex = ref<number | null>(null);
  const validationErrors = ref<string[]>([]);

  const hasChanges = computed(() => {
    if (!formDefinition.value || !originalFormDefinition.value) return false;
    return (
      JSON.stringify(formDefinition.value) !==
      JSON.stringify(originalFormDefinition.value)
    );
  });

  const orgId = computed(() => route.params.orgId as string);
  const formId = computed(() => route.params.formId as string);
  const calendarId = computed(() => route.params.calendarId as string);

  const currentStep = computed(() => {
    if (
      selectedStepIndex.value !== null &&
      formDefinition.value?.steps[selectedStepIndex.value]
    ) {
      return formDefinition.value.steps[selectedStepIndex.value];
    }
    return null;
  });

  const currentField = computed(() => {
    if (
      selectedStepIndex.value !== null &&
      selectedFieldIndex.value !== null &&
      currentStep.value?.fields[selectedFieldIndex.value]
    ) {
      return currentStep.value.fields[selectedFieldIndex.value];
    }
    return null;
  });

  const totalFields = computed(() => {
    if (!formDefinition.value) return 0;
    return formDefinition.value.steps.reduce(
      (sum, step) => sum + step.fields.length,
      0,
    );
  });

  const templateSteps = computed(() => {
    if (!formDefinition.value) return [];
    return formDefinition.value.steps.filter(
      (step) => step.type === StepType.TEMPLATE,
    );
  });

  function migrateFieldData(field: any): Field {
    const { validation, ...cleanField } = field;
    return cleanField as Field;
  }

  function migrateFormData(definition: any): FormDefinition {
    const migrated = { ...definition };
    
    if (migrated.steps) {
      migrated.steps = migrated.steps.map((step: any) => ({
        ...step,
        fields: step.fields.map(migrateFieldData),
      }));
    }
    
    return migrated as FormDefinition;
  }

  async function loadForm(loadFormId?: string) {
    const targetFormId = loadFormId || formId.value;
    if (!targetFormId || !orgId.value) return;

    loading.value = true;
    error.value = "";
    try {
      const definition = await formsService.getById(orgId.value, targetFormId);
      const migratedDefinition = migrateFormData(definition);
      formDefinition.value = migratedDefinition;
      originalFormDefinition.value = JSON.parse(
        JSON.stringify(migratedDefinition),
      );
      validationErrors.value = [];
    } catch (err: any) {
      error.value = "Failed to load form";
      console.error(err);
    } finally {
      loading.value = false;
    }
  }

  async function createForm(request: CreateFormRequest) {
    if (!orgId.value) return null;

    loading.value = true;
    error.value = "";
    try {
      const newForm = await formsService.create(orgId.value, request);
      form.value = newForm;
      const migratedDefinition = migrateFormData(newForm.definition);
      formDefinition.value = migratedDefinition;
      originalFormDefinition.value = JSON.parse(
        JSON.stringify(migratedDefinition),
      );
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
    if (!formDefinition.value || !orgId.value) return;

    const validation = formsService.validateFormDefinition(
      formDefinition.value,
    );
    if (!validation.isValid) {
      validationErrors.value = validation.errors;
      throw new Error("Form validation failed");
    }

    saving.value = true;
    error.value = "";
    validationErrors.value = [];
    try {
      const updateRequest: UpdateFormRequest = {
        formId: formDefinition.value.formId,
        title: formDefinition.value.title,
        description: formDefinition.value.description,
        steps: formDefinition.value.steps,
      };

      const updatedForm = await formsService.update(
        orgId.value,
        formDefinition.value.formId,
        updateRequest,
      );
      form.value = updatedForm;
      originalFormDefinition.value = JSON.parse(
        JSON.stringify(formDefinition.value),
      );
    } catch (err: any) {
      error.value = "Failed to save form";
      console.error(err);
      throw err;
    } finally {
      saving.value = false;
    }
  }

  async function duplicateForm(newFormId: string, newTitle?: string) {
    if (!formDefinition.value || !orgId.value) return null;

    loading.value = true;
    error.value = "";
    try {
      const duplicateRequest: DuplicateFormRequest = {
        newFormId,
        newTitle,
      };

      const duplicatedForm = await formsService.duplicate(
        orgId.value,
        formDefinition.value.formId,
        duplicateRequest,
      );
      return duplicatedForm;
    } catch (err: any) {
      error.value = "Failed to duplicate form";
      console.error(err);
      throw err;
    } finally {
      loading.value = false;
    }
  }

  function updateFormDefinition(updates: Partial<FormDefinition>) {
    if (formDefinition.value) {
      formDefinition.value = { ...formDefinition.value, ...updates };
    }
  }

  function updateFormTitle(title: string) {
    updateFormDefinition({ title });
  }

  function updateFormDescription(description: string) {
    updateFormDefinition({ description });
  }

  function addStep(
    type: StepType = StepType.DYNAMIC,
    templateName?: FormTemplate,
  ) {
    if (!formDefinition.value) return;

    const stepId = `step_${Date.now()}`;
    const title = templateName
      ? formsService.getTemplateLabel(templateName)
      : `Step ${formDefinition.value.steps.length + 1}`;

    let newStep: Step;

    if (type === StepType.TEMPLATE && templateName) {
      newStep = formsService.createTemplateStep(stepId, title, templateName);
    } else {
      newStep = formsService.createEmptyStep(stepId, title);
    }

    formDefinition.value.steps.push(newStep);
    selectedStepIndex.value = formDefinition.value.steps.length - 1;
  }

  function removeStep(index: number) {
    if (
      !formDefinition.value ||
      index < 0 ||
      index >= formDefinition.value.steps.length
    )
      return;

    formDefinition.value.steps.splice(index, 1);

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

  function moveStep(fromIndex: number, toIndex: number) {
    if (
      !formDefinition.value ||
      toIndex < 0 ||
      toIndex >= formDefinition.value.steps.length
    )
      return;

    const [step] = formDefinition.value.steps.splice(fromIndex, 1);
    formDefinition.value.steps.splice(toIndex, 0, step);

    if (selectedStepIndex.value === fromIndex) {
      selectedStepIndex.value = toIndex;
    } else if (selectedStepIndex.value !== null) {
      if (
        selectedStepIndex.value > fromIndex &&
        selectedStepIndex.value <= toIndex
      ) {
        selectedStepIndex.value--;
      } else if (
        selectedStepIndex.value < fromIndex &&
        selectedStepIndex.value >= toIndex
      ) {
        selectedStepIndex.value++;
      }
    }
  }

  function updateStep(index: number, updates: Partial<Step>) {
    if (
      !formDefinition.value ||
      index < 0 ||
      index >= formDefinition.value.steps.length
    )
      return;

    formDefinition.value.steps[index] = {
      ...formDefinition.value.steps[index],
      ...updates,
    };
  }

  function updateStepTitle(index: number, title: string) {
    updateStep(index, { title });
  }

  function updateStepDescription(index: number, description: string) {
    updateStep(index, { description });
  }

  function updateStepType(
    index: number,
    type: StepType,
    templateName?: FormTemplate,
  ) {
    const updates: Partial<Step> = { type };
    if (type === StepType.TEMPLATE && templateName) {
      updates.templateName = templateName;
      updates.templateConfig = {};
    } else if (type === StepType.DYNAMIC) {
      updates.templateName = undefined;
      updates.templateConfig = undefined;
    }
    updateStep(index, updates);
  }

  function updateStepTemplateConfig(index: number, config: TemplateConfig) {
    updateStep(index, { templateConfig: config });
  }

  function addField(stepIndex: number, fieldType: FieldType = FieldType.TEXT) {
    if (
      !formDefinition.value ||
      stepIndex < 0 ||
      stepIndex >= formDefinition.value.steps.length
    )
      return;

    const fieldId = `field_${Date.now()}`;
    const label = `New ${formsService.getFieldTypeLabel(fieldType)} Field`;
    const newField = formsService.createEmptyField(fieldId, label, fieldType);

    formDefinition.value.steps[stepIndex].fields.push(newField);
    selectedStepIndex.value = stepIndex;
    selectedFieldIndex.value =
      formDefinition.value.steps[stepIndex].fields.length - 1;
  }

  function removeField(stepIndex: number, fieldIndex: number) {
    if (
      !formDefinition.value ||
      stepIndex < 0 ||
      stepIndex >= formDefinition.value.steps.length ||
      fieldIndex < 0 ||
      fieldIndex >= formDefinition.value.steps[stepIndex].fields.length
    )
      return;

    formDefinition.value.steps[stepIndex].fields.splice(fieldIndex, 1);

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

  function moveField(stepIndex: number, fromIndex: number, toIndex: number) {
    if (
      !formDefinition.value ||
      stepIndex < 0 ||
      stepIndex >= formDefinition.value.steps.length ||
      toIndex < 0 ||
      toIndex >= formDefinition.value.steps[stepIndex].fields.length
    )
      return;

    const [field] = formDefinition.value.steps[stepIndex].fields.splice(
      fromIndex,
      1,
    );
    formDefinition.value.steps[stepIndex].fields.splice(toIndex, 0, field);

    if (
      selectedStepIndex.value === stepIndex &&
      selectedFieldIndex.value === fromIndex
    ) {
      selectedFieldIndex.value = toIndex;
    } else if (
      selectedStepIndex.value === stepIndex &&
      selectedFieldIndex.value !== null
    ) {
      if (
        selectedFieldIndex.value > fromIndex &&
        selectedFieldIndex.value <= toIndex
      ) {
        selectedFieldIndex.value--;
      } else if (
        selectedFieldIndex.value < fromIndex &&
        selectedFieldIndex.value >= toIndex
      ) {
        selectedFieldIndex.value++;
      }
    }
  }

  function updateField(
    stepIndex: number,
    fieldIndex: number,
    updates: Partial<Field>,
  ) {
    if (
      !formDefinition.value ||
      stepIndex < 0 ||
      stepIndex >= formDefinition.value.steps.length ||
      fieldIndex < 0 ||
      fieldIndex >= formDefinition.value.steps[stepIndex].fields.length
    )
      return;

    formDefinition.value.steps[stepIndex].fields[fieldIndex] = {
      ...formDefinition.value.steps[stepIndex].fields[fieldIndex],
      ...updates,
    };
  }

  function updateFieldType(
    stepIndex: number,
    fieldIndex: number,
    type: FieldType,
  ) {
    updateField(stepIndex, fieldIndex, {
      type,
      valueSource: type === FieldType.DROPDOWN ? undefined : undefined,
    });
  }

  function updateFieldValueSource(
    stepIndex: number,
    fieldIndex: number,
    valueSource: ValueSource,
  ) {
    updateField(stepIndex, fieldIndex, { valueSource });
  }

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

  function resetForm() {
    form.value = null;
    formDefinition.value = null;
    originalFormDefinition.value = null;
    selectedStepIndex.value = null;
    selectedFieldIndex.value = null;
    validationErrors.value = [];
    error.value = "";
  }

  function createNewForm(formId: string, title: string): FormDefinition {
    return formsService.createEmptyForm(formId, title);
  }

  function validateCurrentForm() {
    if (!formDefinition.value)
      return { isValid: false, errors: ["No form definition"] };
    return formsService.validateFormDefinition(formDefinition.value);
  }

  return {
    form: readonly(form),
    formDefinition: formDefinition,
    loading: readonly(loading),
    saving: readonly(saving),
    error: readonly(error),
    selectedStepIndex: readonly(selectedStepIndex),
    selectedFieldIndex: readonly(selectedFieldIndex),
    validationErrors: readonly(validationErrors),

    hasChanges,
    orgId,
    formId,
    calendarId,
    currentStep,
    currentField,
    totalFields,
    templateSteps,

    loadForm,
    createForm,
    saveForm,
    duplicateForm,
    resetForm,
    createNewForm,
    validateCurrentForm,

    updateFormDefinition,
    updateFormTitle,
    updateFormDescription,

    addStep,
    removeStep,
    moveStep,
    updateStep,
    updateStepTitle,
    updateStepDescription,
    updateStepType,
    updateStepTemplateConfig,

    addField,
    removeField,
    moveField,
    updateField,
    updateFieldType,
    updateFieldValueSource,

    selectStep,
    selectField,
    clearSelection,
  };
});

export const useFormManagerStore = defineStore("form-manager", () => {
  const route = useRoute();

  const forms = ref<Form[]>([]);
  const loading = ref(false);
  const error = ref("");
  const searchQuery = ref("");
  const sortBy = ref<"title" | "createdAt" | "updatedAt">("updatedAt");
  const sortOrder = ref<"asc" | "desc">("desc");

  const orgId = computed(() => route.params.orgId as string);

  const filteredForms = computed(() => {
    let filtered = forms.value;

    if (searchQuery.value.trim()) {
      const query = searchQuery.value.toLowerCase();
      filtered = filtered.filter(
        (form) =>
          form.definition.title.toLowerCase().includes(query) ||
          form.definition.description?.toLowerCase().includes(query) ||
          form.formId.toLowerCase().includes(query),
      );
    }

    filtered.sort((a, b) => {
      let aValue: any;
      let bValue: any;

      switch (sortBy.value) {
        case "title":
          aValue = a.definition.title.toLowerCase();
          bValue = b.definition.title.toLowerCase();
          break;
        case "createdAt":
          aValue = new Date(a.createdAt).getTime();
          bValue = new Date(b.createdAt).getTime();
          break;
        case "updatedAt":
          aValue = new Date(a.updatedAt).getTime();
          bValue = new Date(b.updatedAt).getTime();
          break;
        default:
          return 0;
      }

      if (aValue < bValue) return sortOrder.value === "asc" ? -1 : 1;
      if (aValue > bValue) return sortOrder.value === "asc" ? 1 : -1;
      return 0;
    });

    return filtered;
  });

  async function loadForms() {
    if (!orgId.value) return;

    loading.value = true;
    error.value = "";
    try {
      forms.value = await formsService.getAll(orgId.value);
    } catch (err: any) {
      error.value = "Failed to load forms";
      console.error(err);
    } finally {
      loading.value = false;
    }
  }

  async function deleteForm(formId: string) {
    if (!orgId.value) return;

    try {
      await formsService.delete(orgId.value, formId);
      forms.value = forms.value.filter((form) => form.formId !== formId);
    } catch (err: any) {
      error.value = "Failed to delete form";
      console.error(err);
      throw err;
    }
  }

  function updateSearchQuery(query: string) {
    searchQuery.value = query;
  }

  function updateSorting(
    by: typeof sortBy.value,
    order: typeof sortOrder.value,
  ) {
    sortBy.value = by;
    sortOrder.value = order;
  }

  function addForm(form: Form) {
    forms.value.unshift(form);
  }

  function updateForm(updatedForm: Form) {
    const index = forms.value.findIndex((form) => form.id === updatedForm.id);
    if (index !== -1) {
      forms.value[index] = updatedForm;
    }
  }

  return {
    forms: readonly(forms),
    loading: readonly(loading),
    error: readonly(error),
    searchQuery: readonly(searchQuery),
    sortBy: readonly(sortBy),
    sortOrder: readonly(sortOrder),

    orgId,
    filteredForms,

    loadForms,
    deleteForm,
    updateSearchQuery,
    updateSorting,
    addForm,
    updateForm,
  };
});
