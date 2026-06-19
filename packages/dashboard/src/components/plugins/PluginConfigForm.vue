<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import type { ConfigSchema, ConfigField } from '@/types';
import { ConfigFieldRenderer } from './fields';

const { t } = useI18n();

interface FieldGroup {
  key: string;
  label: string;
  fields: [string, ConfigField][];
}

const props = defineProps<{
  schema: ConfigSchema;
  currentConfig?: Record<string, unknown>;
  inheritedConfig?: Record<string, unknown>;
  isSaving?: boolean;
  disabled?: boolean;
  organizationId?: string;
  calendarId?: string;
  activeGroup?: string;
  pluginName?: string;
}>();

const emit = defineEmits<{
  submit: [config: Record<string, unknown>];
  'oauth-changed': [];
}>();

const visibleSchema = computed<ConfigSchema>(() => {
  const result: ConfigSchema = {};
  for (const [key, field] of Object.entries(props.schema)) {
    if (field.hidden) continue;
    result[key] = field;
  }
  return result;
});

const formData = ref<Record<string, unknown>>({});
const errors = ref<Record<string, string>>({});

watch(
  () => props.currentConfig,
  (config) => {
    const data: Record<string, unknown> = {};
    for (const [key, field] of Object.entries(props.schema)) {
      if (field.default !== undefined) {
        data[key] = field.default;
      }
    }
    if (config) {
      Object.assign(data, config);
    }
    formData.value = data;
  },
  { immediate: true },
);

function validate(): boolean {
  errors.value = {};
  let isValid = true;

  for (const [key, fieldConfig] of Object.entries(visibleSchema.value)) {
    if (fieldConfig.visibleWhen) {
      const allMatch = Object.entries(fieldConfig.visibleWhen).every(
        ([depKey, depValue]) => formData.value[depKey] === depValue,
      );
      if (!allMatch) continue;
    }

    const value = formData.value[key];
    const inheritedValue = props.inheritedConfig?.[key];

    if (fieldConfig.required) {
      const hasValue =
        value !== undefined &&
        value !== null &&
        value !== '' &&
        !(Array.isArray(value) && value.length === 0);
      const hasInheritedValue =
        inheritedValue !== undefined &&
        inheritedValue !== null &&
        inheritedValue !== '' &&
        !(Array.isArray(inheritedValue) && inheritedValue.length === 0);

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
    if (Array.isArray(value)) {
      if (value.length > 0) config[key] = value;
    } else if (value !== undefined && value !== null && value !== '') {
      config[key] = value;
    }
  }

  emit('submit', config);
}

function reset() {
  const data: Record<string, unknown> = {};
  for (const [key, field] of Object.entries(props.schema)) {
    if (field.default !== undefined) {
      data[key] = field.default;
    }
  }
  Object.assign(data, props.currentConfig ?? {});
  formData.value = data;
  errors.value = {};
}

function updateFieldValue(key: string, value: unknown) {
  formData.value[key] = value;
  if (errors.value[key]) {
    delete errors.value[key];
  }
}

function sortFields(fields: [string, ConfigField][]) {
  return [...fields].sort(([, a], [, b]) => {
    if (a.required && !b.required) return -1;
    if (!a.required && b.required) return 1;
    return 0;
  });
}

const hasGroups = computed(() => {
  return Object.values(visibleSchema.value).some((field) => field.group);
});

const groups = computed<string[]>(() => {
  if (!hasGroups.value) return [];
  const seen = new Set<string>();
  for (const field of Object.values(visibleSchema.value)) {
    if (field.group) seen.add(field.group);
  }
  return Array.from(seen);
});

const groupedFields = computed<FieldGroup[]>(() => {
  if (!hasGroups.value) return [];

  const groupMap = new Map<string, [string, ConfigField][]>();
  const ungrouped: [string, ConfigField][] = [];

  for (const [key, field] of Object.entries(visibleSchema.value)) {
    if (field.group) {
      if (!groupMap.has(field.group)) groupMap.set(field.group, []);
      groupMap.get(field.group)!.push([key, field]);
    } else {
      ungrouped.push([key, field]);
    }
  }

  const result: FieldGroup[] = [];

  for (const groupKey of groups.value) {
    const fields = groupMap.get(groupKey);
    if (fields?.length) {
      result.push({
        key: groupKey,
        label: groupKey,
        fields: sortFields(fields),
      });
    }
  }

  if (ungrouped.length) {
    result.push({
      key: '_ungrouped',
      label: t('plugins.config.general'),
      fields: sortFields(ungrouped),
    });
  }

  return result;
});

const activeFields = computed(() => {
  if (!hasGroups.value) {
    return sortFields(Object.entries(visibleSchema.value));
  }

  const group = groupedFields.value.find((g) => g.key === props.activeGroup);
  return group?.fields ?? [];
});

const sortedFields = computed(() => {
  return sortFields(Object.entries(visibleSchema.value));
});

defineExpose({
  submit: handleSubmit,
  reset,
  hasGroups,
  groups,
});
</script>

<template>
  <form
    id="plugin-config-form"
    class="space-y-5"
    @submit.prevent="handleSubmit"
  >
    <template v-if="!hasGroups">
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
        :schema="schema"
        :organization-id="organizationId"
        :calendar-id="calendarId"
        :plugin-name="pluginName"
        @update:model-value="updateFieldValue(key, $event)"
        @oauth-connected="emit('oauth-changed')"
        @oauth-disconnected="emit('oauth-changed')"
      />
    </template>

    <template v-else>
      <ConfigFieldRenderer
        v-for="[key, fieldConfig] in activeFields"
        :key="key"
        :field-key="key"
        :config="fieldConfig"
        :model-value="formData[key]"
        :inherited-value="inheritedConfig?.[key]"
        :error="errors[key]"
        :disabled="disabled || isSaving"
        :form-data="formData"
        :schema="schema"
        :organization-id="organizationId"
        :calendar-id="calendarId"
        :plugin-name="pluginName"
        @update:model-value="updateFieldValue(key, $event)"
        @oauth-connected="emit('oauth-changed')"
        @oauth-disconnected="emit('oauth-changed')"
      />
    </template>
  </form>
</template>
