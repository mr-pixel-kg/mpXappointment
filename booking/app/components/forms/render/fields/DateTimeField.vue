<script setup lang="ts">
import { computed } from 'vue';
import { Input } from '~/components/ui/input';
import type { FormField } from '~/types';
import BaseInputField from './BaseInputField.vue';

const props = defineProps<{
  field: FormField;
  modelValue?: { date: string; time: string } | null;
  error?: string;
  disabled?: boolean;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: { date: string; time: string }];
}>();

const { t } = useI18n();

const dateValue = computed({
  get: () => props.modelValue?.date ?? '',
  set: (val) => emit('update:modelValue', { date: val, time: props.modelValue?.time ?? '' }),
});

const timeValue = computed({
  get: () => props.modelValue?.time ?? '',
  set: (val) => emit('update:modelValue', { date: props.modelValue?.date ?? '', time: val }),
});
</script>

<template>
  <BaseInputField :field="field" :error="error" :disabled="disabled">
    <template #default="{ disabled: isDisabled, hasError, ariaDescribedby, ariaInvalid }">
      <div class="flex gap-2">
        <Input
          :id="`${field.id}-date`"
          v-model="dateValue"
          type="date"
          :placeholder="t('forms.render.fields.datetime.datePlaceholder')"
          :disabled="isDisabled"
          :class="{ 'border-destructive': hasError }"
          :aria-describedby="ariaDescribedby"
          :aria-invalid="ariaInvalid"
          class="flex-1"
        />
        <Input
          :id="`${field.id}-time`"
          v-model="timeValue"
          type="time"
          :placeholder="t('forms.render.fields.datetime.timePlaceholder')"
          :disabled="isDisabled"
          :class="{ 'border-destructive': hasError }"
          :aria-invalid="ariaInvalid"
          class="w-32"
        />
      </div>
    </template>
  </BaseInputField>
</template>
