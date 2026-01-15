<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Field, FieldLabel, FieldDescription } from '@/components/ui/field';
import { Separator } from '@/components/ui/separator';
import FieldPalette from './FieldPalette.vue';
import FieldList from './FieldList.vue';
import TemplateStepCard from './TemplateStepCard.vue';
import { FormStepType, type FormStep, type FormField, type FormFieldType } from '@/types';

const props = defineProps<{
  step: FormStep;
  stepIndex: number;
  selectedFieldId: string | null;
}>();

const emit = defineEmits<{
  update: [step: FormStep];
  selectField: [fieldId: string | null];
  addField: [type: FormFieldType];
  updateField: [fieldId: string, field: FormField];
  deleteField: [fieldId: string];
  reorderFields: [fields: FormField[]];
}>();

const { t } = useI18n();

const isCustomStep = computed(() => props.step.type === FormStepType.CUSTOM);
const fields = computed(() => props.step.fields || []);

function updateTitle(value: string) {
  emit('update', { ...props.step, title: value });
}

function updateDescription(value: string) {
  emit('update', { ...props.step, description: value || undefined });
}
</script>

<template>
  <div class="space-y-6">
    <div class="space-y-4">
      <div class="flex items-center gap-2">
        <span class="text-muted-foreground text-sm">
          {{ t('forms.builder.stepNumber', { n: stepIndex + 1 }) }}
        </span>
      </div>

      <Field>
        <FieldLabel>{{ t('forms.builder.stepTitle') }}</FieldLabel>
        <Input
          :model-value="step.title"
          :placeholder="t('forms.builder.stepTitlePlaceholder')"
          :disabled="!isCustomStep"
          @update:model-value="updateTitle($event as string)"
        />
        <FieldDescription v-if="!isCustomStep">
          {{ t('forms.builder.templateTitleLocked') }}
        </FieldDescription>
      </Field>

      <Field>
        <FieldLabel>{{ t('forms.builder.stepDescription') }}</FieldLabel>
        <Textarea
          :model-value="step.description || ''"
          :placeholder="t('forms.builder.stepDescriptionPlaceholder')"
          rows="2"
          @update:model-value="updateDescription($event as string)"
        />
      </Field>
    </div>

    <Separator />

    <template v-if="isCustomStep">
      <FieldPalette @add="emit('addField', $event)" />

      <Separator />

      <FieldList
        :fields="fields"
        :selected-field-id="selectedFieldId"
        @select="emit('selectField', $event)"
        @delete="emit('deleteField', $event)"
        @reorder="emit('reorderFields', $event)"
      />
    </template>

    <TemplateStepCard
      v-else-if="step.templateType"
      :step="step"
      @update:step="emit('update', $event)"
    />
  </div>
</template>
