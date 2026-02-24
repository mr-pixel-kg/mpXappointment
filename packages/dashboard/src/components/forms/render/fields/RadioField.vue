<script setup lang="ts">
import { computed } from 'vue';
import { Label } from '@/components/ui/label';
import { RadioGroupRoot, RadioGroupItem, RadioGroupIndicator } from 'reka-ui';
import { Circle } from 'lucide-vue-next';
import type { FormField } from '@/types';
import { getGridClass } from '../utils';

const props = defineProps<{
  field: FormField;
  modelValue?: string | null;
  error?: string;
  disabled?: boolean;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: string];
}>();

const value = computed({
  get: () => props.modelValue ?? '',
  set: (val) => emit('update:modelValue', val),
});

const options = computed(() => props.field.options ?? []);
const columns = computed(() => props.field.columns ?? 1);
const gridClass = computed(() => getGridClass(columns.value));
</script>

<template>
  <div class="space-y-2">
    <Label class="flex items-center gap-1">
      {{ field.label }}
      <span v-if="field.required" class="text-destructive">*</span>
    </Label>

    <RadioGroupRoot v-model="value" :disabled="disabled" :class="['grid gap-2', gridClass]">
      <div v-for="option in options" :key="option.value" class="flex items-center gap-2">
        <RadioGroupItem
          :id="`${field.id}-${option.value}`"
          :value="option.value"
          class="border-primary text-primary focus-visible:ring-ring aspect-square h-4 w-4 rounded-full border shadow focus:outline-none focus-visible:ring-1 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RadioGroupIndicator class="flex items-center justify-center">
            <Circle class="fill-primary h-2.5 w-2.5" />
          </RadioGroupIndicator>
        </RadioGroupItem>
        <Label :for="`${field.id}-${option.value}`" class="cursor-pointer font-normal">
          {{ option.label || option.value }}
        </Label>
      </div>
    </RadioGroupRoot>

    <p v-if="field.description" class="text-muted-foreground text-sm">
      {{ field.description }}
    </p>
    <p v-if="error" class="text-destructive text-sm">
      {{ error }}
    </p>
  </div>
</template>
