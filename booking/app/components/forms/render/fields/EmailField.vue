<script setup lang="ts">
import { computed } from 'vue';
import { Input } from '~/components/ui/input';
import type { FormField } from '~/types';
import BaseInputField from './BaseInputField.vue';

const props = defineProps<{
  field: FormField;
  modelValue?: string | null;
  error?: string;
  disabled?: boolean;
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
        type="email"
        :placeholder="field.placeholder || t('forms.render.fields.email.placeholder')"
        :disabled="isDisabled"
        :class="{ 'border-destructive': hasError }"
        :aria-describedby="ariaDescribedby"
        :aria-invalid="ariaInvalid"
      />
    </template>
  </BaseInputField>
</template>
