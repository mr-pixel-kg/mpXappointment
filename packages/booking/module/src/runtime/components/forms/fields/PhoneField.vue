<script setup lang="ts">
import type { FormField } from '#imports';
import BaseInput from './BaseInput.vue';

defineProps<{
  field: FormField;
  modelValue?: string | null;
  error?: string;
  disabled?: boolean;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: string];
}>();
</script>

<template>
  <BaseInput
    :field="field"
    :model-value="modelValue"
    :error="error"
    :disabled="disabled"
    input-type="tel"
    placeholder-key="forms.render.fields.phone.placeholder"
    @update:model-value="emit('update:modelValue', $event)"
  />
</template>
