<script setup lang="ts">
import { computed } from 'vue';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '~/components/ui/select';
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

const options = computed(() => props.field.options ?? []);
</script>

<template>
  <BaseInputField :field="field" :error="error" :disabled="disabled">
    <template #default="{ fieldId, disabled: isDisabled, hasError, ariaDescribedby, ariaInvalid }">
      <Select v-model="value" :disabled="isDisabled">
        <SelectTrigger
          :id="fieldId"
          :class="{ 'border-destructive': hasError }"
          :aria-describedby="ariaDescribedby"
          :aria-invalid="ariaInvalid"
        >
          <SelectValue
            :placeholder="field.placeholder || t('forms.render.fields.select.placeholder')"
          />
        </SelectTrigger>
        <SelectContent>
          <SelectItem v-for="option in options" :key="option.value" :value="option.value">
            {{ option.label || option.value }}
          </SelectItem>
        </SelectContent>
      </Select>
    </template>
  </BaseInputField>
</template>
