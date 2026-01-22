import {
  DataProviderType,
  PluginCapability,
  PluginEventType,
  PluginIdEnum,
  PluginScope,
} from '../../constants/plugin.constants';

export interface ConfigFieldOption {
  value: string;
  label: string;
  description?: string;
}

export interface DynamicOptionsConfig {
  type: string;
  dependsOn?: string[];
}

export interface OAuthFieldStatus {
  connected: boolean;
  email?: string;
  connectedAt?: string;
}

export interface ConfigField {
  type: 'string' | 'number' | 'boolean' | 'object' | 'array' | 'enum' | 'oauth';
  required?: boolean;
  secret?: boolean;
  description?: string;
  default?: unknown;
  inheritsFrom?: string;
  options?: ConfigFieldOption[];
  dynamicOptions?: DynamicOptionsConfig;
  allowCustomValue?: boolean;
  oauthProvider?: string;
  oauthStatus?: OAuthFieldStatus;
}

export interface IDynamicOptionsProvider {
  getDynamicOptions(
    optionType: string,
    config: Record<string, unknown>,
  ): Promise<ConfigFieldOption[]>;
  getSupportedOptionTypes(): string[];
}

export interface IOAuthStatusProvider {
  getOAuthStatus(calendarId: string, provider: string): Promise<OAuthFieldStatus>;
}

export interface PluginManifest {
  id: PluginIdEnum;
  name: string;
  version: string;
  description?: string;
  scopes: PluginScope[];
  capabilities: PluginCapability[];
  handledEvents: PluginEventType[];
  providedData: DataProviderType[];
  configSchema: {
    organization?: Record<string, ConfigField>;
    calendar?: Record<string, ConfigField>;
  };
}

export interface IPlugin {
  onLoad?(): Promise<void> | void;
  onUnload?(): Promise<void> | void;
}

export interface RegisteredPlugin {
  manifest: PluginManifest;
  instance: IPlugin;
}

export interface EffectivePluginConfig {
  pluginId: PluginIdEnum;
  organizationId: string;
  calendarId?: string;
  config: Record<string, unknown>;
  isEnabled: boolean;
}
