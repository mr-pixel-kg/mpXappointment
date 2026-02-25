export abstract class PluginQuotaPort {
  abstract isPluginProvisioned(organizationId: string, pluginId: string): Promise<boolean>;
  abstract getProvisionedPlugins(organizationId: string): Promise<{ pluginId: string }[]>;
}
