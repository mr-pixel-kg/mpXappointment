import { SetMetadata } from '@nestjs/common';

import { PluginEventType, PluginIdEnum } from '../../constants/plugin.constants';

export const EVENT_HANDLER_METADATA_KEY = 'EVENT_HANDLER_METADATA';

export interface EventHandlerMetadata {
  pluginId: PluginIdEnum;
  events: PluginEventType[];
}

export function PluginEventHandler(metadata: EventHandlerMetadata): ClassDecorator {
  return SetMetadata(EVENT_HANDLER_METADATA_KEY, metadata);
}
