<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import {
  Field,
  FieldLabel,
  FieldContent,
  FieldDescription,
  FieldError,
} from '@/components/ui/field';
import type { ConfigField } from '@/types';

const { t } = useI18n();

const props = defineProps<{
  fieldKey: string;
  config: ConfigField;
  modelValue?: boolean | null;
  inheritedValue?: boolean | null;
  error?: string;
  disabled?: boolean;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: boolean];
}>();

const value = computed({
  get: () => props.modelValue ?? props.inheritedValue ?? false,
  set: (val) => emit('update:modelValue', val),
});

const showInheritedBadge = computed(
  () =>
    props.inheritedValue !== undefined &&
    props.inheritedValue !== null &&
    (props.modelValue === null || props.modelValue === undefined),
);
</script>

<template>
  <Field
    orientation="horizontal"
    class="rounded-lg border p-4"
  >
    <FieldLabel :for="fieldKey">
      <FieldContent>
        <span class="flex items-center gap-2">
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
        </span>
        <FieldDescription v-if="config.description">
          {{ config.description }}
        </FieldDescription>
        <FieldError
          v-if="error"
          :errors="[error]"
        />
      </FieldContent>
    </FieldLabel>
    <Switch
      :id="fieldKey"
      v-model:model-value="value"
      :disabled="disabled"
    />
  </Field>
</template>
