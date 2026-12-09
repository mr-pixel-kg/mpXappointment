import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import type { PluginIdEnum } from '../../constants/plugin.constants';
import { CalendarPluginConfig } from '../../entities/calendar-plugin-config.entity';
import { OrganizationPluginConfig } from '../../entities/organization-plugin-config.entity';

type Scope = 'calendar' | 'organization';

@Injectable()
export class PluginInternalDataService {
  private readonly logger = new Logger(PluginInternalDataService.name);

  constructor(
    @InjectRepository(CalendarPluginConfig)
    private readonly calPluginRepo: Repository<CalendarPluginConfig>,
    @InjectRepository(OrganizationPluginConfig)
    private readonly orgPluginRepo: Repository<OrganizationPluginConfig>,
  ) {}

  getCalendarInternalData(calendarId: string, pluginId: PluginIdEnum) {
    return this.getInternalData('calendar', calendarId, pluginId);
  }

  updateCalendarInternalData(
    calendarId: string,
    pluginId: PluginIdEnum,
    data: Record<string, unknown>,
  ) {
    return this.updateInternalData('calendar', calendarId, pluginId, data);
  }

  setCalendarInternalData(
    calendarId: string,
    pluginId: PluginIdEnum,
    data: Record<string, unknown>,
  ) {
    return this.setInternalData('calendar', calendarId, pluginId, data);
  }

  clearCalendarInternalData(calendarId: string, pluginId: PluginIdEnum) {
    return this.setInternalData('calendar', calendarId, pluginId, {});
  }

  getOrgInternalData(organizationId: string, pluginId: PluginIdEnum) {
    return this.getInternalData('organization', organizationId, pluginId);
  }

  updateOrgInternalData(
    organizationId: string,
    pluginId: PluginIdEnum,
    data: Record<string, unknown>,
  ) {
    return this.updateInternalData('organization', organizationId, pluginId, data);
  }

  setOrgInternalData(
    organizationId: string,
    pluginId: PluginIdEnum,
    data: Record<string, unknown>,
  ) {
    return this.setInternalData('organization', organizationId, pluginId, data);
  }

  clearOrgInternalData(organizationId: string, pluginId: PluginIdEnum) {
    return this.setInternalData('organization', organizationId, pluginId, {});
  }

  private whereClause(scope: Scope, scopeId: string, pluginId: PluginIdEnum) {
    return scope === 'calendar'
      ? { calendar: { id: scopeId }, pluginId }
      : { organization: { id: scopeId }, pluginId };
  }

  private notFoundMessage(scope: Scope, pluginId: PluginIdEnum) {
    return scope === 'calendar'
      ? `Plugin ${pluginId} not installed for this calendar`
      : `Plugin ${pluginId} not configured for this organization`;
  }

  private async getInternalData(
    scope: Scope,
    scopeId: string,
    pluginId: PluginIdEnum,
  ): Promise<Record<string, unknown>> {
    const where = this.whereClause(scope, scopeId, pluginId);
    const config =
      scope === 'calendar'
        ? await this.calPluginRepo.findOne({ where, select: ['id', 'internalData'] })
        : await this.orgPluginRepo.findOne({ where, select: ['id', 'internalData'] });

    if (!config) {
      throw new NotFoundException(this.notFoundMessage(scope, pluginId));
    }
    return config.internalData || {};
  }

  private async updateInternalData(
    scope: Scope,
    scopeId: string,
    pluginId: PluginIdEnum,
    data: Record<string, unknown>,
  ): Promise<void> {
    const repository = scope === 'calendar' ? this.calPluginRepo : this.orgPluginRepo;
    const scopeColumn = scope === 'calendar' ? 'calendarId' : 'organizationId';

    const result = await repository
      .createQueryBuilder()
      .update()
      .set({
        internalData: () => `COALESCE("internalData", '{}'::jsonb) || CAST(:patch AS jsonb)`,
      })
      .where(`"${scopeColumn}" = :scopeId`, { scopeId })
      .andWhere('"pluginId" = :pluginId', { pluginId })
      .setParameter('patch', JSON.stringify(data))
      .execute();

    if (!result.affected) {
      throw new NotFoundException(this.notFoundMessage(scope, pluginId));
    }

    this.logger.debug(`Internal data updated for plugin ${pluginId} on ${scope} ${scopeId}`);
  }

  private async setInternalData(
    scope: Scope,
    scopeId: string,
    pluginId: PluginIdEnum,
    data: Record<string, unknown>,
  ): Promise<void> {
    const where = this.whereClause(scope, scopeId, pluginId);
    const config =
      scope === 'calendar'
        ? await this.calPluginRepo.findOne({ where })
        : await this.orgPluginRepo.findOne({ where });

    if (!config) {
      throw new NotFoundException(this.notFoundMessage(scope, pluginId));
    }

    config.internalData = data;

    if (scope === 'calendar') {
      await this.calPluginRepo.save(config as CalendarPluginConfig);
    } else {
      await this.orgPluginRepo.save(config as OrganizationPluginConfig);
    }

    this.logger.debug(`Internal data set for plugin ${pluginId} on ${scope} ${scopeId}`);
  }
}
