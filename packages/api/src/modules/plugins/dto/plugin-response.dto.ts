import {
  DataProviderType,
  PluginCapability,
  PluginEventType,
  PluginIdEnum,
  PluginScope,
} from '../constants/plugin.constants';

export class TemplateVariableResponseDto {
  key: string;
  label: string;
  group?: string;
}

export class ConfigFieldOptionResponseDto {
  value: string;
  label: string;
  description?: string;
}

export class DynamicOptionsConfigResponseDto {
  type: string;
  dependsOn?: string[];
}

export class OAuthFieldStatusResponseDto {
  connected: boolean;
  email?: string;
  connectedAt?: string;
}

export class ConfigFieldResponseDto {
  type:
    | 'string'
    | 'number'
    | 'boolean'
    | 'object'
    | 'array'
    | 'enum'
    | 'oauth'
    | 'textarea'
    | 'checkbox'
    | 'radio'
    | 'slider'
    | 'stepper'
    | 'url'
    | 'template';
  label?: string;
  required?: boolean;
  secret?: boolean;
  description?: string;
  default?: unknown;
  inheritsFrom?: string;
  options?: ConfigFieldOptionResponseDto[];
  dynamicOptions?: DynamicOptionsConfigResponseDto;
  allowCustomValue?: boolean;
  oauthProvider?: string;
  oauthStatus?: OAuthFieldStatusResponseDto;
  group?: string;
  placeholder?: string;
  min?: number;
  max?: number;
  step?: number;
  rows?: number;
  suffix?: string;
  hidden?: boolean;
  variables?: TemplateVariableResponseDto[];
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
  author: string;
  description?: string;
  longDescription?: string;
  scopes: PluginScope[];
  capabilities?: PluginCapability[];
  handledEvents?: PluginEventType[];
  providedData?: DataProviderType[];
  configSchema?: PluginConfigSchemaResponseDto;
  iconUrl?: string;
}

export class PluginListItemDto {
  manifest: PluginManifestResponseDto;
  isProvisioned: boolean;
  isEnabled: boolean;
  config?: Record<string, unknown>;
  installationCount: number;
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
