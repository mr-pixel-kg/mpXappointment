<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Field, FieldLabel, FieldDescription, FieldError } from '@/components/ui/field';
import type { ConfigField } from '@/types';

const { t } = useI18n();

const props = defineProps<{
  fieldKey: string;
  config: ConfigField;
  modelValue?: number | null;
  inheritedValue?: number | null;
  error?: string;
  disabled?: boolean;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: number | null];
}>();

const showInheritedBadge = computed(
  () =>
    props.inheritedValue !== undefined &&
    props.inheritedValue !== null &&
    props.modelValue === null,
);

function handleInput(event: Event) {
  const target = event.target as HTMLInputElement;
  const numValue = target.value === '' ? null : Number(target.value);
  emit('update:modelValue', numValue);
}
</script>

<template>
  <Field :data-invalid="!!error || undefined">
    <FieldLabel :for="fieldKey">
      {{ config.label || fieldKey }}
      <span
        v-if="config.required"
        class="text-destructive"
      >*</span>
      <Badge
        v-if="showInheritedBadge"
        variant="outline"
        class="text-xs font-normal"
      >
        {{ t('plugins.config.inheritedFromOrg') }}
      </Badge>
    </FieldLabel>
    <Input
      :id="fieldKey"
      :model-value="modelValue ?? ''"
      type="number"
      :placeholder="showInheritedBadge ? String(inheritedValue) : (config.placeholder ?? '')"
      :min="config.min"
      :max="config.max"
      :disabled="disabled"
      :aria-invalid="!!error || undefined"
      @input="handleInput"
    />
    <FieldDescription v-if="config.description">
      {{ config.description }}
    </FieldDescription>
    <FieldError
      v-if="error"
      :errors="[error]"
    />
  </Field>
</template>
