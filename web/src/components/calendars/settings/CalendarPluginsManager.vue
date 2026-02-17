<script setup lang="ts">
import { ref, computed, onMounted, provide } from 'vue';
import type { PluginManifestResponseDto, PluginListItemDto } from '@/types';
import { PluginContext } from '@/types';
import { usePluginConfig } from '@/composables/usePluginConfig';
import { PluginGrid, PluginConfigDialog } from '@/components/plugins';

const props = defineProps<{
  organizationId: string;
  calendarId: string;
  canManage?: boolean;
}>();

provide('organizationId', props.organizationId);
provide('calendarId', props.calendarId);

const {
  isLoading,
  isSaving,
  currentConfig,
  inheritedConfig,
  plugins,
  resolvedManifest,
  fetchPlugins,
  fetchConfig,
  saveConfig,
  installPlugin,
  uninstallPlugin,
  togglePlugin,
} = usePluginConfig(PluginContext.CALENDAR, {
  organizationId: props.organizationId,
  calendarId: props.calendarId,
});

const configDialogOpen = ref(false);
const selectedPlugin = ref<PluginManifestResponseDto | null>(null);
const isLoadingConfig = ref(false);

const effectivePluginManifest = computed<PluginManifestResponseDto | null>(() => {
  return resolvedManifest.value ?? selectedPlugin.value;
});

function findPlugin(pluginId: string): PluginListItemDto | undefined {
  return plugins.value.find((p) => p.manifest.id === pluginId);
}

async function openConfigDialog(pluginId: string) {
  const plugin = findPlugin(pluginId);
  if (!plugin) return;

  selectedPlugin.value = plugin.manifest;
  configDialogOpen.value = true;
  isLoadingConfig.value = true;

  await fetchConfig(pluginId, { resolveSchema: true });
  isLoadingConfig.value = false;
}

async function handleSaveConfig(config: Record<string, unknown>) {
  if (!selectedPlugin.value) return;

  const success = await saveConfig(selectedPlugin.value.id, config);
  if (success) {
    configDialogOpen.value = false;
    selectedPlugin.value = null;
  }
}

async function handleOAuthChanged() {
  if (!selectedPlugin.value) return;

  isLoadingConfig.value = true;
  await fetchConfig(selectedPlugin.value.id, { resolveSchema: true });
  isLoadingConfig.value = false;
}

async function handleInstall(pluginId: string) {
  const success = await installPlugin(pluginId);
  if (!success) return;

  await fetchPlugins();
}

async function handleUninstall(pluginId: string) {
  const success = await uninstallPlugin(pluginId);
  if (!success) return;

  await fetchPlugins();
}

async function handleToggle(pluginId: string) {
  await togglePlugin(pluginId);
}

onMounted(() => {
  fetchPlugins();
});
</script>

<template>
  <div class="space-y-6">
    <PluginGrid
      :plugins="plugins"
      :context="PluginContext.CALENDAR"
      :is-loading="isLoading"
      :show-config-button="true"
      :can-manage="props.canManage"
      @install="handleInstall"
      @uninstall="handleUninstall"
      @configure="openConfigDialog"
      @toggle="handleToggle"
    />

    <PluginConfigDialog
      v-model:open="configDialogOpen"
      :plugin="effectivePluginManifest"
      :context="PluginContext.CALENDAR"
      :current-config="currentConfig"
      :inherited-config="inheritedConfig"
      :is-loading="isLoadingConfig"
      :is-saving="isSaving"
      :organization-id="organizationId"
      :calendar-id="calendarId"
      @save="handleSaveConfig"
      @oauth-changed="handleOAuthChanged"
    />
  </div>
</template>
