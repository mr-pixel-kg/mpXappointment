<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { ConfigFieldType, type ConfigField, type ConfigSchema } from '@/types';
import { Field, FieldLabel, FieldDescription } from '@/components/ui/field';
import { AlertCircle } from 'lucide-vue-next';
import ConfigTextField from './ConfigTextField.vue';
import ConfigSecretField from './ConfigSecretField.vue';
import ConfigNumberField from './ConfigNumberField.vue';
import ConfigBooleanField from './ConfigBooleanField.vue';
import ConfigSelectField from './ConfigSelectField.vue';
import ConfigOAuthField from './ConfigOAuthField.vue';
import ConfigTextareaField from './ConfigTextareaField.vue';
import ConfigCheckboxField from './ConfigCheckboxField.vue';
import ConfigRadioField from './ConfigRadioField.vue';
import ConfigSliderField from './ConfigSliderField.vue';
import ConfigStepperField from './ConfigStepperField.vue';
import ConfigUrlField from './ConfigUrlField.vue';
import ConfigTemplateField from './ConfigTemplateField.vue';

const { t } = useI18n();

const props = defineProps<{
  fieldKey: string;
  config: ConfigField;
  modelValue?: unknown;
  inheritedValue?: unknown;
  error?: string;
  disabled?: boolean;
  formData?: Record<string, unknown>;
  schema?: ConfigSchema;
  organizationId?: string;
  calendarId?: string;
  pluginName?: string;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: unknown];
  'oauth-connected': [];
  'oauth-disconnected': [];
}>();

const conditionsMet = computed(() => {
  if (!props.config.visibleWhen || !props.formData) return true;
  return Object.entries(props.config.visibleWhen).every(
    ([depKey, depValue]) => props.formData![depKey] === depValue,
  );
});

const conditionDependencyLabels = computed(() => {
  if (!props.config.visibleWhen || !props.schema) return '';
  return Object.entries(props.config.visibleWhen)
    .map(([depKey, depValue]) => {
      const depField = props.schema![depKey];
      const fieldLabel = depField?.label ?? depKey;
      const valueLabel = depField?.options?.find((o) => o.value === depValue)?.label;
      return valueLabel ? `${fieldLabel} → ${valueLabel}` : fieldLabel;
    })
    .join(', ');
});

const fieldComponent = computed(() => {
  if (props.config.type === ConfigFieldType.OAUTH) {
    return ConfigOAuthField;
  }

  if (props.config.secret && props.config.type === ConfigFieldType.STRING) {
    return ConfigSecretField;
  }

  switch (props.config.type) {
    case ConfigFieldType.TEXTAREA:
      return ConfigTextareaField;
    case ConfigFieldType.CHECKBOX:
      return ConfigCheckboxField;
    case ConfigFieldType.RADIO:
      return ConfigRadioField;
    case ConfigFieldType.SLIDER:
      return ConfigSliderField;
    case ConfigFieldType.STEPPER:
      return ConfigStepperField;
    case ConfigFieldType.URL:
      return ConfigUrlField;
    case ConfigFieldType.TEMPLATE:
      return ConfigTemplateField;
    default:
      break;
  }

  if (
    props.config.type === ConfigFieldType.ENUM ||
    props.config.options ||
    props.config.dynamicOptions
  ) {
    return ConfigSelectField;
  }

  switch (props.config.type) {
    case ConfigFieldType.STRING:
      return ConfigTextField;
    case ConfigFieldType.NUMBER:
      return ConfigNumberField;
    case ConfigFieldType.BOOLEAN:
      return ConfigBooleanField;
    case ConfigFieldType.OBJECT:
    case ConfigFieldType.ARRAY:
      return ConfigTextField;
    default:
      return ConfigTextField;
  }
});

function handleUpdate(value: unknown) {
  emit('update:modelValue', value);
}
</script>

<template>
  <Field v-if="!conditionsMet">
    <FieldLabel :for="fieldKey">
      {{ config.label || fieldKey }}
    </FieldLabel>
    <div
      class="text-muted-foreground bg-muted/50 flex items-center gap-2 rounded-md border px-3 py-2.5 text-sm"
    >
      <AlertCircle class="h-4 w-4 shrink-0" />
      {{ t('plugins.config.fields.conditionNotMet', { field: conditionDependencyLabels }) }}
    </div>
    <FieldDescription v-if="config.description">
      {{ config.description }}
    </FieldDescription>
  </Field>

  <component
    :is="fieldComponent"
    v-else
    :field-key="fieldKey"
    :config="config"
    :model-value="modelValue"
    :inherited-value="inheritedValue"
    :error="error"
    :disabled="disabled"
    :form-data="formData"
    :organization-id="organizationId"
    :calendar-id="calendarId"
    :plugin-name="pluginName"
    @update:model-value="handleUpdate"
    @oauth-connected="emit('oauth-connected')"
    @oauth-disconnected="emit('oauth-disconnected')"
  />
</template>
