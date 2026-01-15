<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { Input } from '@/components/ui/input';
import { Field, FieldLabel, FieldDescription } from '@/components/ui/field';
import { FormFieldType, type FieldValidation, type FormFieldType as FieldType } from '@/types';

const props = defineProps<{
  validation?: FieldValidation;
  fieldType: FieldType;
}>();

const emit = defineEmits<{
  update: [validation: FieldValidation | undefined];
}>();

const { t } = useI18n();

const TEXT_FIELD_TYPES: FormFieldType[] = [
  FormFieldType.TEXT,
  FormFieldType.EMAIL,
  FormFieldType.PHONE,
  FormFieldType.TEXTAREA,
];

const isTextType = TEXT_FIELD_TYPES.includes(props.fieldType);

const isNumberType = props.fieldType === FormFieldType.NUMBER;

function updateValidation(updates: Partial<FieldValidation>) {
  const newValidation = { ...props.validation, ...updates };

  if (newValidation.minLength === undefined || newValidation.minLength === null) {
    delete newValidation.minLength;
  }
  if (newValidation.maxLength === undefined || newValidation.maxLength === null) {
    delete newValidation.maxLength;
  }
  if (newValidation.min === undefined || newValidation.min === null) {
    delete newValidation.min;
  }
  if (newValidation.max === undefined || newValidation.max === null) {
    delete newValidation.max;
  }
  if (!newValidation.pattern) {
    delete newValidation.pattern;
  }
  if (!newValidation.customError) {
    delete newValidation.customError;
  }

  if (Object.keys(newValidation).length === 0) {
    emit('update', undefined);
  } else {
    emit('update', newValidation);
  }
}

function parseNumber(value: string): number | undefined {
  if (!value) return undefined;
  const num = Number(value);
  return isNaN(num) ? undefined : num;
}
</script>

<template>
  <div class="space-y-4">
    <template v-if="isTextType">
      <div class="grid grid-cols-2 gap-4">
        <Field>
          <FieldLabel>{{ t('forms.builder.validation.minLength') }}</FieldLabel>
          <Input
            type="number"
            :model-value="validation?.minLength ?? ''"
            min="0"
            :placeholder="t('forms.builder.validation.minLengthPlaceholder')"
            @update:model-value="updateValidation({ minLength: parseNumber($event as string) })"
          />
        </Field>
        <Field>
          <FieldLabel>{{ t('forms.builder.validation.maxLength') }}</FieldLabel>
          <Input
            type="number"
            :model-value="validation?.maxLength ?? ''"
            min="0"
            :placeholder="t('forms.builder.validation.maxLengthPlaceholder')"
            @update:model-value="updateValidation({ maxLength: parseNumber($event as string) })"
          />
        </Field>
      </div>
    </template>

    <template v-if="isNumberType">
      <div class="grid grid-cols-2 gap-4">
        <Field>
          <FieldLabel>{{ t('forms.builder.validation.min') }}</FieldLabel>
          <Input
            type="number"
            :model-value="validation?.min ?? ''"
            :placeholder="t('forms.builder.validation.minPlaceholder')"
            @update:model-value="updateValidation({ min: parseNumber($event as string) })"
          />
        </Field>
        <Field>
          <FieldLabel>{{ t('forms.builder.validation.max') }}</FieldLabel>
          <Input
            type="number"
            :model-value="validation?.max ?? ''"
            :placeholder="t('forms.builder.validation.maxPlaceholder')"
            @update:model-value="updateValidation({ max: parseNumber($event as string) })"
          />
        </Field>
      </div>
    </template>

    <template v-if="isTextType">
      <Field>
        <FieldLabel>{{ t('forms.builder.validation.pattern') }}</FieldLabel>
        <Input
          :model-value="validation?.pattern ?? ''"
          :placeholder="t('forms.builder.validation.patternPlaceholder')"
          @update:model-value="updateValidation({ pattern: ($event as string) || undefined })"
        />
        <FieldDescription>{{ t('forms.builder.validation.patternDescription') }}</FieldDescription>
      </Field>
    </template>

    <Field>
      <FieldLabel>{{ t('forms.builder.validation.customError') }}</FieldLabel>
      <Input
        :model-value="validation?.customError ?? ''"
        :placeholder="t('forms.builder.validation.customErrorPlaceholder')"
        @update:model-value="updateValidation({ customError: ($event as string) || undefined })"
      />
      <FieldDescription>
        {{ t('forms.builder.validation.customErrorDescription') }}
      </FieldDescription>
    </Field>
  </div>
</template>
