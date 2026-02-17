import { SetMetadata } from '@nestjs/common';

import type { PluginIdEnum } from '../../constants/plugin.constants';

export const PLUGIN_METADATA_KEY = 'PLUGIN_METADATA';

export function Plugin(pluginId: PluginIdEnum): ClassDecorator {
  return SetMetadata(PLUGIN_METADATA_KEY, pluginId);
}
