import type { PluginIdEnum } from '../../constants/plugin.constants';

export abstract class PluginQuotaPort {
  abstract isPluginProvisioned(organizationId: string, pluginId: PluginIdEnum): Promise<boolean>;
  abstract getProvisionedPlugins(organizationId: string): Promise<{ pluginId: PluginIdEnum }[]>;
}
