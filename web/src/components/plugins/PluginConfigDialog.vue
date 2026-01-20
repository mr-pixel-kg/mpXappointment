<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import type { PluginManifestResponseDto, ConfigSchema, PluginContext } from '@/types';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import PluginConfigForm from './PluginConfigForm.vue';

const { t } = useI18n();

const props = defineProps<{
  open: boolean;
  plugin: PluginManifestResponseDto | null;
  context?: PluginContext;
  currentConfig?: Record<string, unknown>;
  inheritedConfig?: Record<string, unknown>;
  isLoading?: boolean;
  isSaving?: boolean;
  organizationId?: string;
  calendarId?: string;
}>();

const emit = defineEmits<{
  'update:open': [open: boolean];
  save: [config: Record<string, unknown>];
  'oauth-changed': [];
}>();

const schema = computed<ConfigSchema | null>(() => {
  if (!props.plugin?.configSchema) return null;

  const ctx = props.context ?? 'organization';
  return ctx === 'organization'
    ? (props.plugin.configSchema.organization ?? null)
    : (props.plugin.configSchema.calendar ?? null);
});

function handleOpenChange(open: boolean) {
  emit('update:open', open);
}

function handleSubmit(config: Record<string, unknown>) {
  emit('save', config);
}

function handleCancel() {
  emit('update:open', false);
}
</script>

<template>
  <Dialog :open="open" @update:open="handleOpenChange">
    <DialogContent class="max-h-[85vh] overflow-y-auto sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>
          {{ t('plugins.config.title', { name: plugin?.name ?? '' }) }}
        </DialogTitle>
        <DialogDescription v-if="plugin?.description">
          {{ plugin.description }}
        </DialogDescription>
      </DialogHeader>

      <div v-if="isLoading" class="space-y-4 py-4">
        <Skeleton class="h-10 w-full" />
        <Skeleton class="h-10 w-full" />
        <Skeleton class="h-10 w-full" />
      </div>

      <div v-else-if="!schema" class="text-muted-foreground py-8 text-center">
        {{ t('plugins.config.noSchema') }}
      </div>

      <PluginConfigForm
        v-else
        :schema="schema"
        :current-config="currentConfig"
        :inherited-config="inheritedConfig"
        :is-saving="isSaving"
        :organization-id="organizationId"
        :calendar-id="calendarId"
        @submit="handleSubmit"
        @cancel="handleCancel"
        @oauth-changed="emit('oauth-changed')"
      />
    </DialogContent>
  </Dialog>
</template>
