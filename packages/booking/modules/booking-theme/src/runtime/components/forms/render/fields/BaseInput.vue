<script setup lang="ts">
import { computed } from 'vue';
import BaseInputField from './BaseInputField.vue';
import { useI18n, type FormField } from '#imports';

const props = defineProps<{
  field: FormField;
  modelValue?: string | null;
  error?: string;
  disabled?: boolean;
  inputType?: string;
  placeholderKey: string;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: string];
}>();

const { t } = useI18n();

const value = computed({
  get: () => props.modelValue ?? '',
  set: (val) => emit('update:modelValue', val),
});
</script>

<template>
  <BaseInputField :field="field" :error="error" :disabled="disabled">
    <template #default="{ fieldId, disabled: isDisabled, hasError, ariaDescribedby, ariaInvalid }">
      <Input
        :id="fieldId"
        v-model="value"
        :type="inputType ?? 'text'"
        :placeholder="field.placeholder || t(placeholderKey)"
        :disabled="isDisabled"
        :class="{ 'border-destructive': hasError }"
        :aria-describedby="ariaDescribedby"
        :aria-invalid="ariaInvalid"
      />
    </template>
  </BaseInputField>
</template>
