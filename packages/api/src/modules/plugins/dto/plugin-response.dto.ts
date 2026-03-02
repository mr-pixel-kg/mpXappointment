import {
  DataProviderType,
  PluginCapability,
  PluginEventType,
  PluginIdEnum,
  PluginScope,
} from '../constants/plugin.constants';
import type { ConfigField } from '../infrastructure/interfaces/config-schema.types';

export type ConfigSchemaResponseDto = Record<string, ConfigField>;

export class PluginConfigSchemaResponseDto {
  organization?: ConfigSchemaResponseDto;
  calendar?: ConfigSchemaResponseDto;
}

export class PluginManifestResponseDto {
  id: PluginIdEnum;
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

export function toPluginConfigDto(params: {
  id: string;
  pluginId: PluginIdEnum;
  isProvisioned: boolean;
  isEnabled: boolean;
  config: Record<string, unknown>;
  manifest?: PluginManifestResponseDto;
  createdAt: Date;
  updatedAt: Date;
}): PluginConfigDto {
  return {
    id: params.id,
    pluginId: params.pluginId,
    isProvisioned: params.isProvisioned,
    isEnabled: params.isEnabled,
    config: params.config,
    manifest: params.manifest,
    createdAt: params.createdAt,
    updatedAt: params.updatedAt,
  };
}
