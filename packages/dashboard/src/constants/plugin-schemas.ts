import { ConfigFieldType, type PluginConfigSchema } from '@/types';

export const PLUGIN_SCHEMAS: Record<string, PluginConfigSchema> = {
  'microsoft-calendar': {
    calendar: {
      tenantId: {
        type: ConfigFieldType.STRING,
        required: true,
        description: 'Azure AD Tenant ID',
      },
      clientId: {
        type: ConfigFieldType.STRING,
        required: true,
        description: 'Azure App Client ID',
      },
      clientSecret: {
        type: ConfigFieldType.STRING,
        required: true,
        secret: true,
        description: 'Azure App Client Secret',
      },
      userEmail: {
        type: ConfigFieldType.STRING,
        required: true,
        description: 'Microsoft user email for calendar access',
      },
      calendarId: {
        type: ConfigFieldType.STRING,
        required: false,
        description: 'Specific Calendar ID (leave empty for primary calendar)',
      },
    },
  },
};

export function getPluginSchema(pluginId: string): PluginConfigSchema | null {
  return PLUGIN_SCHEMAS[pluginId] ?? null;
}

export function hasPluginSchema(pluginId: string): boolean {
  return pluginId in PLUGIN_SCHEMAS;
}
