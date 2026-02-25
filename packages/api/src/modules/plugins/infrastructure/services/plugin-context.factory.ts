import { Injectable, Logger } from '@nestjs/common';

import type { CalendarPluginsService } from '../../services/calendar-plugins.service';
import type { OrganizationPluginsService } from '../../services/organization-plugins.service';
import type {
  PluginContext,
  PluginDataAccessor,
  PluginInternalDataAccessor,
} from '../interfaces/plugin-context.interface';
import type { PluginIdEnum } from '../../constants/plugin.constants';
import { PluginDataService } from './plugin-data.service';
import { PluginI18nService } from './plugin-i18n.service';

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
  constructor(
    private readonly pluginId: PluginIdEnum,
    private readonly calendarId: string | undefined,
    private readonly organizationId: string,
    private readonly calService: CalendarPluginsService,
    private readonly orgService: OrganizationPluginsService,
  ) {}

  async get(): Promise<Record<string, unknown>> {
    if (this.calendarId) {
      return this.calService.getInternalData(this.calendarId, this.pluginId);
    }
    return this.orgService.getInternalData(this.organizationId, this.pluginId);
  }

  async update(data: Record<string, unknown>): Promise<void> {
    if (this.calendarId) {
      return this.calService.updateInternalData(this.calendarId, this.pluginId, data);
    }
    return this.orgService.updateInternalData(this.organizationId, this.pluginId, data);
  }

  async set(data: Record<string, unknown>): Promise<void> {
    if (this.calendarId) {
      return this.calService.setInternalData(this.calendarId, this.pluginId, data);
    }
    return this.orgService.setInternalData(this.organizationId, this.pluginId, data);
  }

  async clear(): Promise<void> {
    if (this.calendarId) {
      return this.calService.clearInternalData(this.calendarId, this.pluginId);
    }
    return this.orgService.clearInternalData(this.organizationId, this.pluginId);
  }
}

@Injectable()
export class PluginContextFactory {
  constructor(
    private readonly pluginDataService: PluginDataService,
    private readonly pluginI18nService: PluginI18nService,
  ) {}

  private calendarPluginsService!: CalendarPluginsService;
  private organizationPluginsService!: OrganizationPluginsService;

  setCalendarPluginsService(service: CalendarPluginsService): void {
    this.calendarPluginsService = service;
  }

  setOrganizationPluginsService(service: OrganizationPluginsService): void {
    this.organizationPluginsService = service;
  }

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
        this.calendarPluginsService,
        this.organizationPluginsService,
      ),
      i18n: this.pluginI18nService.forPlugin(params.pluginId),
    };
  }
}
