import type { Logger } from '@nestjs/common';

import type { PluginIdEnum } from '../../constants/plugin.constants';
import type { PluginTranslator } from '../services/plugin-i18n.service';

export interface PluginDataAccessor {
  get(appointmentId: string, key: string): Promise<unknown>;
  set(appointmentId: string, key: string, value: unknown): Promise<void>;
  delete(appointmentId: string, key?: string): Promise<void>;
  getAll(appointmentId: string): Promise<Record<string, unknown>>;
  findByValue(key: string, value: unknown): Promise<string | null>;
}

export interface PluginInternalDataAccessor {
  get(): Promise<Record<string, unknown>>;
  update(data: Record<string, unknown>): Promise<void>;
  set(data: Record<string, unknown>): Promise<void>;
  clear(): Promise<void>;
}

export interface PluginContext<TConfig = Record<string, unknown>> {
  pluginId: PluginIdEnum;
  organizationId: string;
  calendarId?: string;
  config: TConfig;
  logger: Logger;
  data: PluginDataAccessor;
  internalData: PluginInternalDataAccessor;
  i18n: PluginTranslator;
}
