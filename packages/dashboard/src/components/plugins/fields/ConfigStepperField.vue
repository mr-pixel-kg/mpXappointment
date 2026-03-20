<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Field, FieldLabel, FieldDescription, FieldError } from '@/components/ui/field';
import { Minus, Plus } from 'lucide-vue-next';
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

const step = computed(() => props.config.step ?? 1);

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

function decrement() {
  const current = props.modelValue ?? props.inheritedValue ?? 0;
  const newVal = current - step.value;
  if (props.config.min !== undefined && newVal < props.config.min) return;
  emit('update:modelValue', newVal);
}

function increment() {
  const current = props.modelValue ?? props.inheritedValue ?? 0;
  const newVal = current + step.value;
  if (props.config.max !== undefined && newVal > props.config.max) return;
  emit('update:modelValue', newVal);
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
    <div class="flex items-center gap-0">
      <Button
        type="button"
        variant="outline"
        size="icon"
        class="shrink-0 rounded-r-none border-r-0"
        :disabled="disabled || (config.min !== undefined && (modelValue ?? 0) <= config.min)"
        @click="decrement"
      >
        <Minus class="h-4 w-4" />
      </Button>
      <Input
        :id="fieldKey"
        :model-value="modelValue ?? ''"
        type="number"
        class="[appearance:textfield] rounded-none text-center font-mono [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
        :min="config.min"
        :max="config.max"
        :step="step"
        :placeholder="showInheritedBadge ? String(inheritedValue) : (config.placeholder ?? '')"
        :disabled="disabled"
        :aria-invalid="!!error || undefined"
        @input="handleInput"
      />
      <Button
        type="button"
        variant="outline"
        size="icon"
        class="shrink-0 rounded-l-none border-l-0"
        :disabled="disabled || (config.max !== undefined && (modelValue ?? 0) >= config.max)"
        @click="increment"
      >
        <Plus class="h-4 w-4" />
      </Button>
      <span
        v-if="config.suffix"
        class="text-muted-foreground ml-2 shrink-0 text-xs"
      >
        {{ config.suffix }}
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
