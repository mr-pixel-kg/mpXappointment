<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Field, FieldLabel, FieldDescription, FieldError } from '@/components/ui/field';
import { AlertCircle } from 'lucide-vue-next';
import type { ConfigField } from '@/types';

const { t } = useI18n();

const props = defineProps<{
  fieldKey: string;
  config: ConfigField;
  modelValue?: string[] | null;
  inheritedValue?: string[] | null;
  error?: string;
  disabled?: boolean;
  formData?: Record<string, unknown>;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: string[]];
}>();

const selectedValues = computed(() => props.modelValue ?? []);

const showInheritedBadge = computed(
  () =>
    props.inheritedValue !== undefined &&
    props.inheritedValue !== null &&
    (props.modelValue === null || props.modelValue === undefined),
);

const dependenciesMet = computed(() => {
  if (!props.config.dynamicOptions?.dependsOn || !props.formData) return true;
  return props.config.dynamicOptions.dependsOn.every(
    (dep) => props.formData![dep] !== undefined && props.formData![dep] !== '',
  );
});

const availableOptions = computed(() => props.config.options ?? []);

function isChecked(value: string): boolean {
  return selectedValues.value.includes(value);
}

function toggleOption(optionValue: string) {
  const current = [...selectedValues.value];
  const index = current.indexOf(optionValue);
  if (index === -1) {
    current.push(optionValue);
  } else {
    current.splice(index, 1);
  }
  emit('update:modelValue', current);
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

    <div
      v-if="config.dynamicOptions && !dependenciesMet"
      class="text-muted-foreground bg-muted/50 flex items-center gap-2 rounded-md border px-3 py-2.5 text-sm"
    >
      <AlertCircle class="h-4 w-4 shrink-0" />
      {{ t('plugins.config.fields.select.fillDependencies') }}
    </div>

    <div
      v-else-if="availableOptions.length === 0"
      class="text-muted-foreground bg-muted/50 rounded-md border px-3 py-2.5 text-sm"
    >
      {{ t('plugins.config.fields.select.noOptions') }}
    </div>

    <div
      v-else
      class="divide-border divide-y rounded-md border"
    >
      <label
        v-for="option in availableOptions"
        :key="option.value"
        class="hover:bg-muted/50 flex cursor-pointer items-start gap-3 px-3 py-3 transition-colors"
        :class="{ 'opacity-50': disabled }"
      >
        <Checkbox
          :checked="isChecked(option.value)"
          :disabled="disabled"
          class="mt-0.5"
          @update:checked="toggleOption(option.value)"
        />
        <div class="min-w-0 flex-1">
          <div class="text-sm font-medium">{{ option.label }}</div>
          <div
            v-if="option.description"
            class="text-muted-foreground mt-0.5 text-xs leading-snug"
          >
            {{ option.description }}
          </div>
        </div>
      </label>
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
