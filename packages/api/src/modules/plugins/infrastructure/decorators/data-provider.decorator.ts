import { SetMetadata } from '@nestjs/common';

import { DataProviderType, PluginIdEnum } from '../../constants/plugin.constants';

export const DATA_PROVIDER_METADATA_KEY = 'DATA_PROVIDER_METADATA';

export interface DataProviderMetadata {
  pluginId: PluginIdEnum;
  dataType: DataProviderType;
}

export function PluginDataProvider(metadata: DataProviderMetadata): ClassDecorator {
  return SetMetadata(DATA_PROVIDER_METADATA_KEY, metadata);
}
