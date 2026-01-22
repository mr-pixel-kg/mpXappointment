<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { Save, Pencil, Eye } from 'lucide-vue-next';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import StepList from './StepList.vue';
import StepEditor from './StepEditor.vue';
import FieldEditor from './FieldEditor.vue';
import AddStepDialog from './AddStepDialog.vue';
import { FormRenderer } from '@/components/forms/render';
import { FormStepType, type FormSchema, type FormStep, type FormField } from '@/types';

const props = defineProps<{
  schema: FormSchema | null;
  isLoading?: boolean;
}>();

const emit = defineEmits<{
  save: [schema: FormSchema];
}>();

const { t } = useI18n();

const activeTab = ref<'editor' | 'preview'>('editor');

const steps = ref<FormStep[]>([]);
const selectedStepIndex = ref<number>(0);
const selectedFieldId = ref<string | null>(null);
const addStepDialogOpen = ref(false);
const lastSavedSchema = ref<string | null>(null);

watch(
  () => props.schema,
  (newSchema) => {
    const newSchemaJson = newSchema?.steps ? JSON.stringify(newSchema.steps) : null;

    const isNewSchema = lastSavedSchema.value !== newSchemaJson;

    if (newSchema?.steps) {
      steps.value = JSON.parse(JSON.stringify(newSchema.steps));
    } else {
      steps.value = [];
    }

    if (isNewSchema) {
      selectedStepIndex.value = 0;
      selectedFieldId.value = null;
    } else {
      if (selectedStepIndex.value >= steps.value.length) {
        selectedStepIndex.value = Math.max(0, steps.value.length - 1);
      }
    }

    lastSavedSchema.value = null;
  },
  { immediate: true },
);

const selectedStep = computed(() => steps.value[selectedStepIndex.value] || null);

const selectedField = computed(() => {
  if (!selectedStep.value || !selectedFieldId.value) return null;
  if (selectedStep.value.type !== FormStepType.CUSTOM) return null;
  return selectedStep.value.fields?.find((f) => f.id === selectedFieldId.value) || null;
});

const hasChanges = computed(() => {
  const original = props.schema?.steps || [];
  if (steps.value.length !== original.length) return true;
  return JSON.stringify(steps.value) !== JSON.stringify(original);
});

const isCustomStep = computed(() => selectedStep.value?.type === FormStepType.CUSTOM);

const currentSchema = computed<FormSchema>(() => ({
  steps: steps.value,
  settings: props.schema?.settings || {
    showProgressBar: true,
    showStepTitles: true,
    allowStepNavigation: false,
  },
}));

function generateId(): string {
  return `${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}

function handleSelectStep(index: number) {
  selectedStepIndex.value = index;
  selectedFieldId.value = null;
}

function handleAddStep(step: FormStep) {
  steps.value.push(step);
  selectedStepIndex.value = steps.value.length - 1;
  selectedFieldId.value = null;
  addStepDialogOpen.value = false;
}

function handleUpdateStep(index: number, updatedStep: FormStep) {
  steps.value[index] = updatedStep;
}

function handleDeleteStep(index: number) {
  steps.value.splice(index, 1);
  if (selectedStepIndex.value >= steps.value.length) {
    selectedStepIndex.value = Math.max(0, steps.value.length - 1);
  }
  selectedFieldId.value = null;
}

function handleReorderSteps(newSteps: FormStep[]) {
  steps.value = newSteps;
}

function handleSelectField(fieldId: string | null) {
  selectedFieldId.value = fieldId;
}

function handleAddField(type: FormField['type']) {
  if (!selectedStep.value || selectedStep.value.type !== FormStepType.CUSTOM) return;

  const newField: FormField = {
    id: `field_${generateId()}`,
    type,
    label: '',
    required: false,
  };

  if (['select', 'multiselect', 'radio', 'checkbox'].includes(type)) {
    newField.options = [{ value: 'option1', label: '' }];
  }

  if (type === 'rating') {
    newField.rateMin = 1;
    newField.rateMax = 5;
    newField.rateType = 'stars';
  }

  const stepIndex = selectedStepIndex.value;
  const step = steps.value[stepIndex];
  if (!step) return;
  if (!step.fields) {
    step.fields = [];
  }
  step.fields.push(newField);
  selectedFieldId.value = newField.id;
}

function handleUpdateField(fieldId: string, updatedField: FormField) {
  if (!selectedStep.value || selectedStep.value.type !== FormStepType.CUSTOM) return;

  const stepIndex = selectedStepIndex.value;
  const step = steps.value[stepIndex];
  if (!step?.fields) return;
  const fieldIndex = step.fields.findIndex((f) => f.id === fieldId);
  if (fieldIndex !== -1) {
    step.fields[fieldIndex] = updatedField;
  }
}

function handleDeleteField(fieldId: string) {
  if (!selectedStep.value || selectedStep.value.type !== FormStepType.CUSTOM) return;

  const stepIndex = selectedStepIndex.value;
  const step = steps.value[stepIndex];
  if (!step?.fields) return;
  const fieldIndex = step.fields.findIndex((f) => f.id === fieldId);
  if (fieldIndex !== -1) {
    step.fields.splice(fieldIndex, 1);
    selectedFieldId.value = null;
  }
}

function handleReorderFields(newFields: FormField[]) {
  if (!selectedStep.value || selectedStep.value.type !== FormStepType.CUSTOM) return;
  const step = steps.value[selectedStepIndex.value];
  if (step) {
    step.fields = newFields;
  }
}

function handleSave() {
  const schema: FormSchema = {
    steps: steps.value,
    settings: props.schema?.settings || {
      showProgressBar: true,
      showStepTitles: true,
      allowStepNavigation: false,
    },
  };
  lastSavedSchema.value = JSON.stringify(schema.steps);
  emit('save', schema);
}
</script>

<template>
  <Tabs v-model="activeTab" class="flex h-full flex-col">
    <div class="flex items-center justify-between pb-4">
      <TabsList class="grid w-48 grid-cols-2">
        <TabsTrigger value="editor" class="gap-2">
          <Pencil class="h-4 w-4" />
          {{ t('forms.builder.tabs.editor') }}
        </TabsTrigger>
        <TabsTrigger value="preview" class="gap-2">
          <Eye class="h-4 w-4" />
          {{ t('forms.builder.tabs.preview') }}
        </TabsTrigger>
      </TabsList>

      <div class="flex items-center gap-4">
        <span v-if="activeTab === 'editor'" class="text-muted-foreground text-sm">
          {{ t('forms.builder.stepCount', { count: steps.length }) }}
        </span>
        <Button type="button" :disabled="!hasChanges || isLoading" @click="handleSave">
          <Save class="mr-2 h-4 w-4" />
          {{ isLoading ? t('common.status.saving') : t('common.actions.saveChanges') }}
        </Button>
      </div>
    </div>

    <Separator class="mb-4" />

    <TabsContent value="editor" class="mt-0 flex-1">
      <div class="flex h-full gap-4">
        <div class="flex w-1/3 shrink-0 flex-col gap-4 overflow-y-auto">
          <StepList
            :steps="steps"
            :selected-index="selectedStepIndex"
            @select="handleSelectStep"
            @delete="handleDeleteStep"
            @reorder="handleReorderSteps"
            @add="addStepDialogOpen = true"
          />

          <template v-if="selectedField && isCustomStep">
            <Separator />
            <FieldEditor
              :field="selectedField"
              :all-fields="steps.flatMap((s) => s.fields || [])"
              @update="handleUpdateField(selectedField!.id, $event)"
              @close="selectedFieldId = null"
            />
          </template>
        </div>

        <Separator orientation="vertical" />

        <div class="flex-1 overflow-y-auto">
          <StepEditor
            v-if="selectedStep"
            :step="selectedStep"
            :step-index="selectedStepIndex"
            :selected-field-id="selectedFieldId"
            @update="handleUpdateStep(selectedStepIndex, $event)"
            @select-field="handleSelectField"
            @add-field="handleAddField"
            @update-field="handleUpdateField"
            @delete-field="handleDeleteField"
            @reorder-fields="handleReorderFields"
          />
          <div v-else class="text-muted-foreground flex h-full items-center justify-center">
            {{ t('forms.builder.noStepSelected') }}
          </div>
        </div>
      </div>
    </TabsContent>

    <TabsContent value="preview" class="mt-0 flex-1 overflow-auto">
      <div class="mx-auto max-w-2xl py-4">
        <FormRenderer :schema="currentSchema" :preview-mode="true" />
      </div>
    </TabsContent>

    <AddStepDialog v-model:open="addStepDialogOpen" @add="handleAddStep" />
  </Tabs>
</template>
