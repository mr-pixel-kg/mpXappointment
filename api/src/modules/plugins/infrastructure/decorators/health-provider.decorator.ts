import { SetMetadata } from '@nestjs/common';

import { PluginIdEnum } from '../../constants/plugin.constants';

export const HEALTH_PROVIDER_METADATA_KEY = 'HEALTH_PROVIDER_METADATA';

export interface HealthProviderMetadata {
  pluginId: PluginIdEnum;
  name: string;
  timeout?: number;
}

export function PluginHealthProvider(metadata: HealthProviderMetadata): ClassDecorator {
  return SetMetadata(HEALTH_PROVIDER_METADATA_KEY, metadata);
}
