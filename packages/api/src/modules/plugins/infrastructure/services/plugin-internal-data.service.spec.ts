import { NotFoundException } from '@nestjs/common';
import type { Repository } from 'typeorm';

import { createMockQueryBuilder, createMockRepository } from '../../../../test/mocks';
import { PluginIdEnum } from '../../constants/plugin.constants';
import { CalendarPluginConfig } from '../../entities/calendar-plugin-config.entity';
import { OrganizationPluginConfig } from '../../entities/organization-plugin-config.entity';
import { PluginInternalDataService } from './plugin-internal-data.service';

describe('PluginInternalDataService', () => {
  const build = () => {
    const calRepo = createMockRepository<CalendarPluginConfig>();
    const orgRepo = createMockRepository<OrganizationPluginConfig>();
    const qb = createMockQueryBuilder<CalendarPluginConfig>();
    calRepo.createQueryBuilder!.mockReturnValue(qb);
    orgRepo.createQueryBuilder!.mockReturnValue(qb);
    const service = new PluginInternalDataService(
      calRepo as unknown as Repository<CalendarPluginConfig>,
      orgRepo as unknown as Repository<OrganizationPluginConfig>,
    );
    return { service, calRepo, orgRepo, qb };
  };

  it('merges the patch atomically in a single update for a calendar', async () => {
    const { service, calRepo, qb } = build();
    qb.execute!.mockResolvedValue({ affected: 1 });

    await service.updateCalendarInternalData('cal-1', PluginIdEnum.MICROSOFT_CALENDAR, {
      token: 'x',
    });

    expect(calRepo.findOne).not.toHaveBeenCalled();
    expect(calRepo.save).not.toHaveBeenCalled();
    const setArg = qb.set!.mock.calls[0][0] as { internalData: () => string };
    expect(setArg.internalData()).toContain('|| CAST(:patch AS jsonb)');
    expect(qb.where).toHaveBeenCalledWith('"calendarId" = :scopeId', { scopeId: 'cal-1' });
    expect(qb.setParameter).toHaveBeenCalledWith('patch', JSON.stringify({ token: 'x' }));
  });

  it('scopes organization updates by organizationId', async () => {
    const { service, orgRepo, qb } = build();
    qb.execute!.mockResolvedValue({ affected: 1 });

    await service.updateOrgInternalData('org-1', PluginIdEnum.MICROSOFT_CALENDAR, { a: 1 });

    expect(orgRepo.createQueryBuilder).toHaveBeenCalled();
    expect(qb.where).toHaveBeenCalledWith('"organizationId" = :scopeId', { scopeId: 'org-1' });
  });

  it('throws NotFoundException when no config row matches', async () => {
    const { service, qb } = build();
    qb.execute!.mockResolvedValue({ affected: 0 });

    await expect(
      service.updateCalendarInternalData('cal-1', PluginIdEnum.MICROSOFT_CALENDAR, {}),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
