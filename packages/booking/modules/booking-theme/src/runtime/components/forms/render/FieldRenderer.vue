<script setup lang="ts">
import { computed } from 'vue';
import { resolveField, isLayoutElement, type FormField } from '#imports';
import { TextField } from './fields';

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

const componentToRender = computed(() => {
  const component = resolveField(props.field.type);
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
