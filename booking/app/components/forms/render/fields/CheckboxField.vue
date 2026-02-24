<script setup lang="ts">
import { computed } from 'vue';
import { Label } from '~/components/ui/label';
import { CheckboxRoot, CheckboxIndicator } from 'reka-ui';
import { Check } from 'lucide-vue-next';
import type { FormField } from '~/types';
import { getGridClass } from '../utils';

const props = defineProps<{
  field: FormField;
  modelValue?: string[] | null;
  error?: string;
  disabled?: boolean;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: string[]];
}>();

const selectedValues = computed(() => props.modelValue ?? []);
const options = computed(() => props.field.options ?? []);
const columns = computed(() => props.field.columns ?? 1);
const gridClass = computed(() => getGridClass(columns.value));

function toggleValue(optionValue: string) {
  if (selectedValues.value.includes(optionValue)) {
    emit(
      'update:modelValue',
      selectedValues.value.filter((v) => v !== optionValue),
    );
  } else {
    emit('update:modelValue', [...selectedValues.value, optionValue]);
  }
}

function isChecked(optionValue: string): boolean {
  return selectedValues.value.includes(optionValue);
}
</script>

<template>
  <div class="space-y-2">
    <Label class="flex items-center gap-1">
      {{ field.label }}
      <span v-if="field.required" class="text-destructive">*</span>
    </Label>

    <div :class="['grid gap-2', gridClass]">
      <div v-for="option in options" :key="option.value" class="flex items-center gap-2">
        <CheckboxRoot
          :id="`${field.id}-${option.value}`"
          :checked="isChecked(option.value)"
          :disabled="disabled"
          class="border-primary focus-visible:ring-ring data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground peer h-4 w-4 shrink-0 rounded-sm border shadow focus-visible:ring-1 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
          @update:checked="toggleValue(option.value)"
        >
          <CheckboxIndicator class="flex items-center justify-center text-current">
            <Check class="h-4 w-4" />
          </CheckboxIndicator>
        </CheckboxRoot>
        <Label :for="`${field.id}-${option.value}`" class="cursor-pointer font-normal">
          {{ option.label || option.value }}
        </Label>
      </div>
    </div>

    <p v-if="field.description" class="text-muted-foreground text-sm">
      {{ field.description }}
    </p>
    <p v-if="error" class="text-destructive text-sm">
      {{ error }}
    </p>
  </div>
</template>
