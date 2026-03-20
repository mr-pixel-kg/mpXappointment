<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { Slider } from '@/components/ui/slider';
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
  'update:modelValue': [value: number];
}>();

const min = computed(() => props.config.min ?? 0);
const max = computed(() => props.config.max ?? 100);
const step = computed(() => props.config.step ?? 1);

const sliderValue = computed({
  get: () => [props.modelValue ?? props.inheritedValue ?? min.value],
  set: (val) => emit('update:modelValue', val[0]!),
});

const displayValue = computed(() => {
  const val = props.modelValue ?? props.inheritedValue ?? min.value;
  return props.config.suffix ? `${val}${props.config.suffix}` : String(val);
});

const showInheritedBadge = computed(
  () =>
    props.inheritedValue !== undefined &&
    props.inheritedValue !== null &&
    props.modelValue === null,
);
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
    <div class="flex items-center gap-4">
      <Slider
        :id="fieldKey"
        v-model="sliderValue"
        :min="min"
        :max="max"
        :step="step"
        :disabled="disabled"
        class="flex-1"
      />
      <span class="text-foreground min-w-12 text-right font-mono text-sm font-medium">
        {{ displayValue }}
      </span>
    </div>
    <FieldDescription v-if="config.description">
      {{ config.description }}
    </FieldDescription>
    <FieldError
      v-if="error"
      :errors="[error]"
    />
  </Field>
</template>
