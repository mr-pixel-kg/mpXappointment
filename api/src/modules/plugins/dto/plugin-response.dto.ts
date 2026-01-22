import {
  DataProviderType,
  PluginCapability,
  PluginEventType,
  PluginIdEnum,
  PluginScope,
} from '../constants/plugin.constants';

export class ConfigFieldOptionResponseDto {
  value: string;
  label: string;
  description?: string;
}

export class DynamicOptionsConfigResponseDto {
  type: string;
  dependsOn?: string[];
}

export class ConfigFieldResponseDto {
  type: 'string' | 'number' | 'boolean' | 'object' | 'array' | 'enum' | 'oauth';
  required?: boolean;
  secret?: boolean;
  description?: string;
  default?: unknown;
  inheritsFrom?: string;
  options?: ConfigFieldOptionResponseDto[];
  dynamicOptions?: DynamicOptionsConfigResponseDto;
  allowCustomValue?: boolean;
  oauthProvider?: string;
}

export type ConfigSchemaResponseDto = Record<string, ConfigFieldResponseDto>;

export class PluginConfigSchemaResponseDto {
  organization?: ConfigSchemaResponseDto;
  calendar?: ConfigSchemaResponseDto;
}

export class PluginManifestResponseDto {
  id: string;
  name: string;
  version: string;
  description?: string;
  scopes: PluginScope[];
  capabilities: PluginCapability[];
  handledEvents: PluginEventType[];
  providedData: DataProviderType[];
  configSchema?: PluginConfigSchemaResponseDto;
}

export class PluginListItemDto {
  manifest: PluginManifestResponseDto;
  isProvisioned: boolean;
  isEnabled: boolean;
  config?: Record<string, unknown>;
}

export class PluginConfigDto {
  id: string;
  pluginId: PluginIdEnum;
  isProvisioned: boolean;
  isEnabled: boolean;
  config: Record<string, unknown>;
  manifest?: PluginManifestResponseDto;
  createdAt: Date;
  updatedAt: Date;
}
