<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import type { ConfigSchema } from '@/types';
import { Button } from '@/components/ui/button';
import { ConfigFieldRenderer } from './fields';

const { t } = useI18n();

const props = defineProps<{
  schema: ConfigSchema;
  currentConfig?: Record<string, unknown>;
  inheritedConfig?: Record<string, unknown>;
  isSaving?: boolean;
  disabled?: boolean;
  organizationId?: string;
  calendarId?: string;
}>();

const emit = defineEmits<{
  submit: [config: Record<string, unknown>];
  cancel: [];
  'oauth-changed': [];
}>();

const formData = ref<Record<string, unknown>>({});
const errors = ref<Record<string, string>>({});

watch(
  () => props.currentConfig,
  (config) => {
    if (config) {
      formData.value = { ...config };
    }
  },
  { immediate: true },
);

function validate(): boolean {
  errors.value = {};
  let isValid = true;

  for (const [key, fieldConfig] of Object.entries(props.schema)) {
    const value = formData.value[key];
    const inheritedValue = props.inheritedConfig?.[key];

    if (fieldConfig.required) {
      const hasValue = value !== undefined && value !== null && value !== '';
      const hasInheritedValue =
        inheritedValue !== undefined && inheritedValue !== null && inheritedValue !== '';

      if (!hasValue && !hasInheritedValue) {
        errors.value[key] = t('validation.required');
        isValid = false;
      }
    }
  }

  return isValid;
}

function handleSubmit() {
  if (!validate()) return;

  const config: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(formData.value)) {
    if (value !== undefined && value !== null && value !== '') {
      config[key] = value;
    }
  }

  emit('submit', config);
}

function updateFieldValue(key: string, value: unknown) {
  formData.value[key] = value;
  if (errors.value[key]) {
    delete errors.value[key];
  }
}

const sortedFields = computed(() => {
  return Object.entries(props.schema).sort(([, a], [, b]) => {
    if (a.required && !b.required) return -1;
    if (!a.required && b.required) return 1;
    return 0;
  });
});
</script>

<template>
  <form class="space-y-4" @submit.prevent="handleSubmit">
    <ConfigFieldRenderer
      v-for="[key, fieldConfig] in sortedFields"
      :key="key"
      :field-key="key"
      :config="fieldConfig"
      :model-value="formData[key]"
      :inherited-value="inheritedConfig?.[key]"
      :error="errors[key]"
      :disabled="disabled || isSaving"
      :form-data="formData"
      :organization-id="organizationId"
      :calendar-id="calendarId"
      @update:model-value="updateFieldValue(key, $event)"
      @oauth-connected="emit('oauth-changed')"
      @oauth-disconnected="emit('oauth-changed')"
    />

    <div class="flex justify-end gap-2 pt-4">
      <Button type="button" variant="outline" :disabled="isSaving" @click="emit('cancel')">
        {{ t('common.actions.cancel') }}
      </Button>
      <Button type="submit" :disabled="isSaving">
        {{ isSaving ? t('common.status.saving') : t('common.actions.save') }}
      </Button>
    </div>
  </form>
</template>
