<script setup lang="ts">
import { computed } from 'vue';
import { ConfigFieldType, type ConfigField } from '@/types';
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

const props = defineProps<{
  fieldKey: string;
  config: ConfigField;
  modelValue?: unknown;
  inheritedValue?: unknown;
  error?: string;
  disabled?: boolean;
  formData?: Record<string, unknown>;
  organizationId?: string;
  calendarId?: string;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: unknown];
  'oauth-connected': [];
  'oauth-disconnected': [];
}>();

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
  <component
    :is="fieldComponent"
    :field-key="fieldKey"
    :config="config"
    :model-value="modelValue"
    :inherited-value="inheritedValue"
    :error="error"
    :disabled="disabled"
    :form-data="formData"
    :organization-id="organizationId"
    :calendar-id="calendarId"
    @update:model-value="handleUpdate"
    @oauth-connected="emit('oauth-connected')"
    @oauth-disconnected="emit('oauth-disconnected')"
  />
</template>
