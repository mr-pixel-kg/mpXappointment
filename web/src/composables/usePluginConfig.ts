import { ref, computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import { organizationPluginsApi, calendarPluginsApi } from '@/api/plugins.api';
import type {
  PluginContext,
  PluginContextIds,
  ConfigSchema,
  PluginManifestResponseDto,
  PluginListItemDto,
} from '@/types';

export function usePluginConfig(context: PluginContext, ids: PluginContextIds) {
  const { t } = useI18n();

  const isLoading = ref(false);
  const isSaving = ref(false);
  const currentConfig = ref<Record<string, unknown>>({});
  const orgConfig = ref<Record<string, unknown>>({});
  const plugins = ref<PluginListItemDto[]>([]);
  const resolvedManifest = ref<PluginManifestResponseDto | null>(null);

  async function fetchPlugins(): Promise<void> {
    isLoading.value = true;
    try {
      if (context === 'organization') {
        plugins.value = await organizationPluginsApi.getAll(ids.organizationId);
      } else if (ids.calendarId) {
        plugins.value = await calendarPluginsApi.getAll(ids.organizationId, ids.calendarId);
      }
    } catch (error) {
      console.error('Failed to fetch plugins:', error);
      toast.error(t('organizations.settings.messages.pluginsLoadError'));
    } finally {
      isLoading.value = false;
    }
  }

  async function fetchConfig(
    pluginId: string,
    options?: { resolveSchema?: boolean },
  ): Promise<void> {
    isLoading.value = true;
    try {
      if (context === 'organization') {
        const config = await organizationPluginsApi.getOne(ids.organizationId, pluginId);
        currentConfig.value = config.config ?? {};
        resolvedManifest.value = config.manifest ?? null;
      } else if (ids.calendarId) {
        const [calendarConfig, orgPluginConfig] = await Promise.all([
          calendarPluginsApi.getOne(ids.organizationId, ids.calendarId, pluginId, {
            resolveSchema: options?.resolveSchema,
          }),
          organizationPluginsApi.getOne(ids.organizationId, pluginId).catch(() => null),
        ]);
        currentConfig.value = calendarConfig.config ?? {};
        orgConfig.value = orgPluginConfig?.config ?? {};
        resolvedManifest.value = calendarConfig.manifest ?? null;
      }
    } catch (error) {
      console.error('Failed to fetch plugin config:', error);
      toast.error(t('plugins.config.loadError'));
    } finally {
      isLoading.value = false;
    }
  }

  async function saveConfig(pluginId: string, config: Record<string, unknown>): Promise<boolean> {
    isSaving.value = true;
    try {
      if (context === 'organization') {
        await organizationPluginsApi.update(ids.organizationId, pluginId, { config });
      } else if (ids.calendarId) {
        await calendarPluginsApi.update(ids.organizationId, ids.calendarId, pluginId, { config });
      }

      currentConfig.value = config;

      toast.success(t('plugins.config.saved'));

      return true;
    } catch (error) {
      console.error('Failed to save plugin config:', error);
      toast.error(t('plugins.config.saveError'));
      return false;
    } finally {
      isSaving.value = false;
    }
  }

  function getSchema(manifest: PluginManifestResponseDto | undefined): ConfigSchema | null {
    if (!manifest?.configSchema) return null;

    return context === 'organization'
      ? (manifest.configSchema.organization ?? null)
      : (manifest.configSchema.calendar ?? null);
  }

  async function installPlugin(pluginId: string): Promise<boolean> {
    try {
      if (context === 'organization') {
        await organizationPluginsApi.install(ids.organizationId, pluginId);
      } else if (ids.calendarId) {
        await calendarPluginsApi.install(ids.organizationId, ids.calendarId, pluginId);
      }

      const plugin = plugins.value.find((p) => p.manifest.id === pluginId);
      if (plugin) {
        plugin.isEnabled = true;
        plugin.config = {};
      }

      toast.success(t('organizations.settings.messages.pluginInstalled'));

      return true;
    } catch (error) {
      console.error('Failed to install plugin:', error);
      toast.error(t('organizations.settings.messages.pluginInstallError'));
      return false;
    }
  }

  async function uninstallPlugin(pluginId: string): Promise<boolean> {
    try {
      if (context === 'organization') {
        await organizationPluginsApi.uninstall(ids.organizationId, pluginId);
      } else if (ids.calendarId) {
        await calendarPluginsApi.remove(ids.organizationId, ids.calendarId, pluginId);
      }

      const plugin = plugins.value.find((p) => p.manifest.id === pluginId);
      if (plugin) {
        plugin.isEnabled = false;
        plugin.config = undefined;
      }

      toast.success(t('organizations.settings.messages.pluginUninstalled'));

      return true;
    } catch (error) {
      console.error('Failed to uninstall plugin:', error);
      toast.error(t('organizations.settings.messages.pluginUninstallError'));
      return false;
    }
  }

  async function togglePlugin(pluginId: string): Promise<boolean> {
    const plugin = plugins.value.find((p) => p.manifest.id === pluginId);
    if (!plugin) return false;

    const newEnabled = !plugin.isEnabled;
    try {
      if (context === 'organization') {
        await organizationPluginsApi.update(ids.organizationId, pluginId, {
          isEnabled: newEnabled,
        });
      } else if (ids.calendarId) {
        await calendarPluginsApi.update(ids.organizationId, ids.calendarId, pluginId, {
          isEnabled: newEnabled,
        });
      }

      plugin.isEnabled = newEnabled;

      toast.success(
        newEnabled
          ? t('organizations.settings.messages.pluginEnabled')
          : t('organizations.settings.messages.pluginDisabled'),
      );

      return true;
    } catch (error) {
      console.error('Failed to toggle plugin:', error);
      toast.error(t('organizations.settings.messages.pluginToggleError'));
      return false;
    }
  }

  const inheritedConfig = computed(() => {
    return context === 'calendar' ? orgConfig.value : undefined;
  });

  return {
    isLoading,
    isSaving,
    currentConfig,
    inheritedConfig,
    plugins,
    resolvedManifest,

    fetchPlugins,
    fetchConfig,
    saveConfig,
    getSchema,
    installPlugin,
    uninstallPlugin,
    togglePlugin,
  };
}
