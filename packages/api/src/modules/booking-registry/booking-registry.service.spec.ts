import { NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { createMockRepository, type MockRepository } from '../../test/mocks';
import { Organization } from '../organizations/entities/organization.entity';
import { BookingRegistryService } from './booking-registry.service';
import {
  BookingInstanceHealth,
  BookingInstanceStatus,
} from './constants/booking-registry.constants';
import { BookingInstance } from './entities/booking-instance.entity';

describe('BookingRegistryService', () => {
  let service: BookingRegistryService;
  let instanceRepository: MockRepository<BookingInstance>;

  beforeEach(async () => {
    instanceRepository = createMockRepository<BookingInstance>();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BookingRegistryService,
        { provide: getRepositoryToken(BookingInstance), useValue: instanceRepository },
        { provide: getRepositoryToken(Organization), useValue: createMockRepository() },
        { provide: ConfigService, useValue: { get: jest.fn() } },
      ],
    }).compile();

    service = module.get(BookingRegistryService);
  });

  describe('heartbeat', () => {
    it('marks the instance healthy when no health report is sent', async () => {
      instanceRepository.update!.mockResolvedValue({ affected: 1 });

      await service.heartbeat('instance-1');

      expect(instanceRepository.update).toHaveBeenCalledWith(
        expect.objectContaining({ instanceId: 'instance-1' }),
        expect.objectContaining({ status: BookingInstanceStatus.HEALTHY, healthChecks: null }),
      );
    });

    it('marks the instance healthy and stores the checks when all checks pass', async () => {
      instanceRepository.update!.mockResolvedValue({ affected: 1 });
      const checks = { api: { status: 'ok' as const }, render: { status: 'ok' as const } };

      await service.heartbeat('instance-1', BookingInstanceHealth.OK, checks);

      expect(instanceRepository.update).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ status: BookingInstanceStatus.HEALTHY, healthChecks: checks }),
      );
    });

    it('marks the instance unhealthy when it reports failing checks', async () => {
      instanceRepository.update!.mockResolvedValue({ affected: 1 });
      const checks = {
        api: { status: 'ok' as const },
        render: { status: 'error' as const, message: 'Page render returned HTTP 500' },
      };

      await service.heartbeat('instance-1', BookingInstanceHealth.DEGRADED, checks);

      expect(instanceRepository.update).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ status: BookingInstanceStatus.UNHEALTHY, healthChecks: checks }),
      );
    });

    it('throws when the instance is not registered', async () => {
      instanceRepository.update!.mockResolvedValue({ affected: 0 });

      await expect(
        service.heartbeat('missing', BookingInstanceHealth.DEGRADED, {}),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
