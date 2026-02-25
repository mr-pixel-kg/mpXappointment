import {
  DataProviderType,
  PluginCapability,
  PluginEventType,
  PluginIdEnum,
  PluginScope,
} from '../../constants/plugin.constants';
import type { PluginContext } from './plugin-context.interface';

export type {
  TemplateVariable,
  ConfigFieldOption,
  DynamicOptionsConfig,
  OAuthFieldStatus,
  ConfigField,
  IDynamicOptionsProvider,
  IOAuthStatusProvider,
} from './config-schema.types';

import type { ConfigField } from './config-schema.types';

export interface PluginManifest {
  id: PluginIdEnum | string;
  name: string;
  version: string;
  author: string;
  description?: string;
  longDescription?: string;
  scopes: PluginScope[];
  capabilities?: PluginCapability[];
  handledEvents?: PluginEventType[];
  providedData?: DataProviderType[];
  configSchema: {
    organization?: Record<string, ConfigField>;
    calendar?: Record<string, ConfigField>;
  };
}

export interface IPlugin {
  onLoad?(context: PluginContext): Promise<void> | void;
  onUnload?(context: PluginContext): Promise<void> | void;
  createManifest(lang?: string): PluginManifest;
}

export interface EffectivePluginConfig {
  pluginId: PluginIdEnum;
  organizationId: string;
  calendarId?: string;
  config: Record<string, unknown>;
  isEnabled: boolean;
}
