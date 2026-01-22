import { SetMetadata } from '@nestjs/common';

import type { PluginManifest } from '../interfaces/plugin.interface';

export const PLUGIN_METADATA_KEY = 'PLUGIN_METADATA';

export function Plugin(manifest: PluginManifest): ClassDecorator {
  return SetMetadata(PLUGIN_METADATA_KEY, manifest);
}
