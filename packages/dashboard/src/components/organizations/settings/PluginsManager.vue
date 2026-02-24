<script setup lang="ts">
import { ref, onMounted } from 'vue';
import type { PluginListItemDto, PluginManifestResponseDto } from '@/types';
import { PluginContext } from '@/types';
import { usePluginConfig } from '@/composables/usePluginConfig';
import { PluginGrid, PluginConfigDialog } from '@/components/plugins';

const props = defineProps<{
  organizationId: string;
  canManage?: boolean;
}>();

const {
  isLoading,
  isSaving,
  currentConfig,
  plugins,
  fetchPlugins,
  fetchConfig,
  saveConfig,
  installPlugin,
  uninstallPlugin,
  togglePlugin,
} = usePluginConfig(PluginContext.ORGANIZATION, { organizationId: props.organizationId });

const configDialogOpen = ref(false);
const selectedPlugin = ref<PluginManifestResponseDto | null>(null);
const isLoadingConfig = ref(false);

function findPlugin(pluginId: string): PluginListItemDto | undefined {
  return plugins.value.find((p) => p.manifest.id === pluginId);
}

async function openConfigDialog(pluginId: string) {
  const plugin = findPlugin(pluginId);
  if (!plugin) return;

  selectedPlugin.value = plugin.manifest;
  configDialogOpen.value = true;
  isLoadingConfig.value = true;

  await fetchConfig(pluginId);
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

async function handleInstall(pluginId: string) {
  await installPlugin(pluginId);
}

async function handleUninstall(pluginId: string) {
  await uninstallPlugin(pluginId);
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
      :context="PluginContext.ORGANIZATION"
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
      :plugin="selectedPlugin"
      :context="PluginContext.ORGANIZATION"
      :current-config="currentConfig"
      :is-loading="isLoadingConfig"
      :is-saving="isSaving"
      @save="handleSaveConfig"
    />
  </div>
</template>
