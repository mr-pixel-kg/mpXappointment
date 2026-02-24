<script setup lang="ts">
import { computed } from 'vue';
import { Label } from '~/components/ui/label';
import type { FormField } from '~/types';

const props = defineProps<{
  field: FormField;
  error?: string;
  disabled?: boolean;
}>();

const errorId = computed(() => `${props.field.id}-error`);
const descriptionId = computed(() => `${props.field.id}-description`);
const ariaDescribedby = computed(
  () =>
    [props.field.description ? descriptionId.value : '', props.error ? errorId.value : '']
      .filter(Boolean)
      .join(' ') || undefined,
);
</script>

<template>
  <div class="space-y-2">
    <Label :for="field.id" class="flex items-center gap-1">
      <slot name="label-icon" />
      {{ field.label }}
      <span v-if="field.required" class="text-destructive">*</span>
    </Label>
    <slot
      :field-id="field.id"
      :disabled="disabled"
      :has-error="!!error"
      :aria-describedby="ariaDescribedby"
      :aria-invalid="!!error || undefined"
    />
    <p v-if="field.description" :id="descriptionId" class="text-muted-foreground text-sm">
      {{ field.description }}
    </p>
    <p v-if="error" :id="errorId" class="text-destructive text-sm" role="alert">
      {{ error }}
    </p>
  </div>
</template>
