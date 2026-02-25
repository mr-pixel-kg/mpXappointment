import { Injectable, Logger } from '@nestjs/common';

import type {
  PluginContext,
  PluginDataAccessor,
  PluginInternalDataAccessor,
} from '../interfaces/plugin-context.interface';
import type { PluginIdEnum } from '../../constants/plugin.constants';
import { PluginDataService } from './plugin-data.service';
import { PluginI18nService } from './plugin-i18n.service';
import { PluginInternalDataService } from './plugin-internal-data.service';

class ScopedPluginDataAccessor implements PluginDataAccessor {
  constructor(
    private readonly pluginId: PluginIdEnum,
    private readonly service: PluginDataService,
  ) {}

  get(appointmentId: string, key: string): Promise<unknown> {
    return this.service.get(this.pluginId, appointmentId, key);
  }

  set(appointmentId: string, key: string, value: unknown): Promise<void> {
    return this.service.set(this.pluginId, appointmentId, key, value);
  }

  delete(appointmentId: string, key?: string): Promise<void> {
    return this.service.delete(this.pluginId, appointmentId, key);
  }

  getAll(appointmentId: string): Promise<Record<string, unknown>> {
    return this.service.getAll(this.pluginId, appointmentId);
  }

  findByValue(key: string, value: unknown): Promise<string | null> {
    return this.service.findByValue(this.pluginId, key, value);
  }
}

class ScopedInternalDataAccessor implements PluginInternalDataAccessor {
  private readonly scope: 'calendar' | 'organization';
  private readonly scopeId: string;

  constructor(
    private readonly pluginId: PluginIdEnum,
    calendarId: string | undefined,
    organizationId: string,
    private readonly internalDataService: PluginInternalDataService,
  ) {
    this.scope = calendarId ? 'calendar' : 'organization';
    this.scopeId = calendarId ?? organizationId;
  }

  async get(): Promise<Record<string, unknown>> {
    return this.scope === 'calendar'
      ? this.internalDataService.getCalendarInternalData(this.scopeId, this.pluginId)
      : this.internalDataService.getOrgInternalData(this.scopeId, this.pluginId);
  }

  async update(data: Record<string, unknown>): Promise<void> {
    return this.scope === 'calendar'
      ? this.internalDataService.updateCalendarInternalData(this.scopeId, this.pluginId, data)
      : this.internalDataService.updateOrgInternalData(this.scopeId, this.pluginId, data);
  }

  async set(data: Record<string, unknown>): Promise<void> {
    return this.scope === 'calendar'
      ? this.internalDataService.setCalendarInternalData(this.scopeId, this.pluginId, data)
      : this.internalDataService.setOrgInternalData(this.scopeId, this.pluginId, data);
  }

  async clear(): Promise<void> {
    return this.scope === 'calendar'
      ? this.internalDataService.clearCalendarInternalData(this.scopeId, this.pluginId)
      : this.internalDataService.clearOrgInternalData(this.scopeId, this.pluginId);
  }
}

@Injectable()
export class PluginContextFactory {
  constructor(
    private readonly pluginDataService: PluginDataService,
    private readonly pluginI18nService: PluginI18nService,
    private readonly pluginInternalDataService: PluginInternalDataService,
  ) {}

  create<TConfig = Record<string, unknown>>(params: {
    pluginId: PluginIdEnum;
    organizationId: string;
    calendarId?: string;
    config: Record<string, unknown>;
  }): PluginContext<TConfig> {
    return {
      pluginId: params.pluginId,
      organizationId: params.organizationId,
      calendarId: params.calendarId,
      config: params.config as TConfig,
      logger: new Logger(`Plugin:${params.pluginId}`),
      data: new ScopedPluginDataAccessor(params.pluginId, this.pluginDataService),
      internalData: new ScopedInternalDataAccessor(
        params.pluginId,
        params.calendarId,
        params.organizationId,
        this.pluginInternalDataService,
      ),
      i18n: this.pluginI18nService.forPlugin(params.pluginId),
    };
  }
}
