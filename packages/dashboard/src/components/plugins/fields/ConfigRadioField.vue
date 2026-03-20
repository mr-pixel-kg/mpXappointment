<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Badge } from '@/components/ui/badge';
import { Field, FieldLabel, FieldDescription, FieldError } from '@/components/ui/field';
import type { ConfigField } from '@/types';

const { t } = useI18n();

const props = defineProps<{
  fieldKey: string;
  config: ConfigField;
  modelValue?: string | null;
  inheritedValue?: string | null;
  error?: string;
  disabled?: boolean;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: string];
}>();

const value = computed({
  get: () => props.modelValue ?? props.inheritedValue ?? '',
  set: (val) => emit('update:modelValue', val),
});

const showInheritedBadge = computed(
  () =>
    props.inheritedValue !== undefined &&
    props.inheritedValue !== null &&
    (props.modelValue === null || props.modelValue === undefined),
);

const availableOptions = computed(() => props.config.options ?? []);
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

    <RadioGroup
      v-model="value"
      :disabled="disabled"
      class="divide-border divide-y rounded-md border"
    >
      <label
        v-for="option in availableOptions"
        :key="option.value"
        class="hover:bg-muted/50 flex cursor-pointer items-start gap-3 px-3 py-3 transition-colors"
        :class="{ 'opacity-50': disabled }"
      >
        <RadioGroupItem
          :value="option.value"
          class="mt-0.5"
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
    </RadioGroup>

    <FieldDescription v-if="config.description">
      {{ config.description }}
    </FieldDescription>
    <FieldError
      v-if="error"
      :errors="[error]"
    />
  </Field>
</template>
