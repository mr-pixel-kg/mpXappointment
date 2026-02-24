<script setup lang="ts">
import { computed, type Component } from 'vue';
import { FormFieldType, type FormField } from '~/types';
import { isLayoutElement } from './utils';
import {
  TextField,
  EmailField,
  PhoneField,
  NumberField,
  TextareaField,
  SelectField,
  MultiSelectField,
  RadioField,
  CheckboxField,
  RatingField,
  DateField,
  TimeField,
  DateTimeField,
  HeadingField,
  ParagraphField,
  DividerField,
} from './fields';

const props = defineProps<{
  field: FormField;
  modelValue: unknown;
  error?: string;
  disabled?: boolean;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: unknown];
}>();

const value = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val),
});

const fieldComponents: Partial<Record<FormFieldType, Component>> = {
  [FormFieldType.TEXT]: TextField,
  [FormFieldType.EMAIL]: EmailField,
  [FormFieldType.PHONE]: PhoneField,
  [FormFieldType.NUMBER]: NumberField,
  [FormFieldType.TEXTAREA]: TextareaField,
  [FormFieldType.SELECT]: SelectField,
  [FormFieldType.MULTISELECT]: MultiSelectField,
  [FormFieldType.RADIO]: RadioField,
  [FormFieldType.CHECKBOX]: CheckboxField,
  [FormFieldType.RATING]: RatingField,
  [FormFieldType.DATE]: DateField,
  [FormFieldType.TIME]: TimeField,
  [FormFieldType.DATETIME]: DateTimeField,
  [FormFieldType.HEADING]: HeadingField,
  [FormFieldType.PARAGRAPH]: ParagraphField,
  [FormFieldType.DIVIDER]: DividerField,
};

const componentToRender = computed(() => {
  const component = fieldComponents[props.field.type];
  if (!component) {
    console.warn(
      `[FieldRenderer] Unknown field type: "${props.field.type}". Falling back to TextField.`,
    );
  }
  return component || TextField;
});

const isLayout = computed(() => isLayoutElement(props.field.type));
</script>

<template>
  <component :is="componentToRender" v-if="isLayout" :field="field" />
  <component
    :is="componentToRender"
    v-else
    v-model="value"
    :field="field"
    :error="error"
    :disabled="disabled"
  />
</template>
