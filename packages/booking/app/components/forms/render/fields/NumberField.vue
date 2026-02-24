<script setup lang="ts">
import { computed } from 'vue';
import { Input } from '~/components/ui/input';
import type { FormField } from '~/types';
import BaseInputField from './BaseInputField.vue';

const props = defineProps<{
  field: FormField;
  modelValue?: number | null;
  error?: string;
  disabled?: boolean;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: number | null];
}>();

const { t } = useI18n();

const value = computed({
  get: () =>
    props.modelValue !== null && props.modelValue !== undefined ? String(props.modelValue) : '',
  set: (val) => {
    if (val === '') {
      emit('update:modelValue', null);
    } else {
      const num = Number(val);
      emit('update:modelValue', isNaN(num) ? null : num);
    }
  },
});
</script>

<template>
  <BaseInputField :field="field" :error="error" :disabled="disabled">
    <template #default="{ fieldId, disabled: isDisabled, hasError, ariaDescribedby, ariaInvalid }">
      <Input
        :id="fieldId"
        v-model="value"
        type="number"
        :placeholder="field.placeholder || t('forms.render.fields.number.placeholder')"
        :min="field.validation?.min"
        :max="field.validation?.max"
        :disabled="isDisabled"
        :class="{ 'border-destructive': hasError }"
        :aria-describedby="ariaDescribedby"
        :aria-invalid="ariaInvalid"
      />
    </template>
  </BaseInputField>
</template>
