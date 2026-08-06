import { BadRequestException, Logger, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { createMockRepository, type MockRepository } from '../../../test/mocks';
import {
  resetCalendarFactory,
  createMockOverride,
  resetAvailabilityOverrideFactory,
} from '../../../test/factories';
import { AuditService } from '../../audit/audit.service';
import { ActorType, AuditStatus, EventTypes } from '../../audit/constants/audit.constants';
import { AvailabilityOverride } from '../entities/availability-override.entity';
import { AvailabilityOverrideTimeKind } from '../enums/availability-override-time-kind.enum';
import { AvailabilityOverrideService } from './availability-override.service';

jest.spyOn(Logger.prototype, 'debug').mockImplementation(() => undefined);

describe('AvailabilityOverrideService', () => {
  let service: AvailabilityOverrideService;
  let overrideRepository: MockRepository<AvailabilityOverride>;
  let mockAuditService: jest.Mocked<AuditService>;

  beforeEach(async () => {
    resetCalendarFactory();
    resetAvailabilityOverrideFactory();

    overrideRepository = createMockRepository<AvailabilityOverride>();
    mockAuditService = {
      log: jest.fn(),
    } as unknown as jest.Mocked<AuditService>;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AvailabilityOverrideService,
        { provide: getRepositoryToken(AvailabilityOverride), useValue: overrideRepository },
        { provide: AuditService, useValue: mockAuditService },
      ],
    }).compile();

    service = module.get<AvailabilityOverrideService>(AvailabilityOverrideService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getOverrides', () => {
    it('should return all overrides for a calendar', async () => {
      const override1 = createMockOverride({
        startAt: '2025-06-01T09:00:00',
        endAt: '2025-06-01T17:00:00',
      });
      const override2 = createMockOverride({
        startAt: '2025-06-02T09:00:00',
        endAt: '2025-06-02T17:00:00',
      });

      overrideRepository.find!.mockResolvedValue([override2, override1]);

      const result = await service.getOverrides('cal-1', {});

      expect(result).toHaveLength(2);
      expect(result[0].startAt).toBe('2025-06-01T09:00:00');
      expect(result[1].startAt).toBe('2025-06-02T09:00:00');
      expect(overrideRepository.find).toHaveBeenCalledWith({
        where: { calendar: { id: 'cal-1' } },
      });
    });

    it('should filter by date range when startDate and endDate are provided', async () => {
      const inside = createMockOverride({
        startAt: '2025-06-15T09:00:00',
        endAt: '2025-06-15T17:00:00',
      });
      const before = createMockOverride({
        startAt: '2025-05-20T09:00:00',
        endAt: '2025-05-20T17:00:00',
      });
      const after = createMockOverride({
        startAt: '2025-07-05T09:00:00',
        endAt: '2025-07-05T17:00:00',
      });

      overrideRepository.find!.mockResolvedValue([before, inside, after]);

      const result = await service.getOverrides('cal-1', {
        startDate: '2025-06-01',
        endDate: '2025-06-30',
      });

      expect(result).toHaveLength(1);
      expect(result[0].startAt).toBe('2025-06-15T09:00:00');
    });

    it('should include all-day overrides that fall within the range', async () => {
      const allDay = createMockOverride({
        timeKind: AvailabilityOverrideTimeKind.ALL_DAY,
        startDate: '2025-06-10',
        endDate: '2025-06-13',
      });

      overrideRepository.find!.mockResolvedValue([allDay]);

      const result = await service.getOverrides('cal-1', {
        startDate: '2025-06-01',
        endDate: '2025-06-30',
      });

      expect(result).toHaveLength(1);
      expect(result[0].timeKind).toBe(AvailabilityOverrideTimeKind.ALL_DAY);
      expect(result[0].startAt).toBeNull();
      expect(result[0].startDate).toBe('2025-06-10');
      expect(result[0].endDate).toBe('2025-06-13');
    });

    it('should return empty array when no overrides exist', async () => {
      overrideRepository.find!.mockResolvedValue([]);

      const result = await service.getOverrides('cal-1', {});

      expect(result).toEqual([]);
    });
  });

  describe('createOverride', () => {
    const calendarId = 'cal-1';
    const userId = 'user-1';

    it('should create override and log audit', async () => {
      const dto = {
        startAt: '2025-07-01T09:00:00',
        endAt: '2025-07-01T17:00:00',
        isAvailable: true,
        title: 'Extra hours',
      };

      const savedOverride = createMockOverride({
        id: 'override-new',
        startAt: '2025-07-01T09:00:00',
        endAt: '2025-07-01T17:00:00',
        isAvailable: true,
        title: 'Extra hours',
      });

      overrideRepository.create!.mockReturnValue(savedOverride);
      overrideRepository.save!.mockResolvedValue(savedOverride);

      const result = await service.createOverride(calendarId, userId, dto);

      expect(result.id).toBe('override-new');
      expect(result.startAt).toBe('2025-07-01T09:00:00');
      expect(result.endAt).toBe('2025-07-01T17:00:00');
      expect(result.isAvailable).toBe(true);
      expect(result.title).toBe('Extra hours');

      expect(overrideRepository.create).toHaveBeenCalledWith({
        calendar: { id: calendarId },
        timeKind: AvailabilityOverrideTimeKind.TIMED,
        startAt: '2025-07-01T09:00:00',
        endAt: '2025-07-01T17:00:00',
        startDate: null,
        endDate: null,
        isAvailable: true,
        title: 'Extra hours',
      });

      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: userId,
          actorType: ActorType.USER,
          eventType: EventTypes.CALENDAR_AVAILABILITY.OVERRIDE_CREATED,
          resourceType: 'availability_override',
          resourceId: 'override-new',
          status: AuditStatus.SUCCESS,
          metadata: {
            calendarId,
            isAvailable: true,
            title: 'Extra hours',
          },
        }),
      );
    });

    it('should throw BadRequestException when endAt <= startAt', async () => {
      const dto = {
        startAt: '2025-07-01T17:00:00',
        endAt: '2025-07-01T09:00:00',
        isAvailable: false,
      };

      await expect(service.createOverride(calendarId, userId, dto)).rejects.toThrow(
        new BadRequestException('endAt must be greater than startAt'),
      );

      expect(overrideRepository.create).not.toHaveBeenCalled();
      expect(mockAuditService.log).not.toHaveBeenCalled();
    });

    it('should create an all-day override from startDate/endDate', async () => {
      const dto = {
        startDate: '2025-12-24',
        endDate: '2025-12-27',
        isAvailable: false,
        title: 'Christmas',
      };

      const savedOverride = createMockOverride({
        id: 'override-new',
        timeKind: AvailabilityOverrideTimeKind.ALL_DAY,
        startDate: '2025-12-24',
        endDate: '2025-12-27',
        isAvailable: false,
        title: 'Christmas',
      });

      overrideRepository.create!.mockReturnValue(savedOverride);
      overrideRepository.save!.mockResolvedValue(savedOverride);

      const result = await service.createOverride(calendarId, userId, dto);

      expect(overrideRepository.create).toHaveBeenCalledWith({
        calendar: { id: calendarId },
        timeKind: AvailabilityOverrideTimeKind.ALL_DAY,
        startAt: null,
        endAt: null,
        startDate: '2025-12-24',
        endDate: '2025-12-27',
        isAvailable: false,
        title: 'Christmas',
      });
      expect(result.timeKind).toBe(AvailabilityOverrideTimeKind.ALL_DAY);
      expect(result.startAt).toBeNull();
      expect(result.startDate).toBe('2025-12-24');
    });

    it('should throw BadRequestException when timed and all-day fields are mixed', async () => {
      const dto = {
        startAt: '2025-07-01T09:00:00',
        endAt: '2025-07-01T17:00:00',
        startDate: '2025-07-01',
        endDate: '2025-07-02',
        isAvailable: false,
      };

      await expect(service.createOverride(calendarId, userId, dto)).rejects.toThrow(
        BadRequestException,
      );
      expect(overrideRepository.create).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException when endDate <= startDate', async () => {
      const dto = {
        startDate: '2025-07-02',
        endDate: '2025-07-01',
        isAvailable: false,
      };

      await expect(service.createOverride(calendarId, userId, dto)).rejects.toThrow(
        new BadRequestException('endDate must be greater than startDate'),
      );
      expect(overrideRepository.create).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException when all-day override is missing endDate', async () => {
      const dto = {
        startDate: '2025-07-01',
        isAvailable: false,
      };

      await expect(service.createOverride(calendarId, userId, dto)).rejects.toThrow(
        new BadRequestException('All-day overrides require both startDate and endDate'),
      );
      expect(overrideRepository.create).not.toHaveBeenCalled();
    });

    it('should normalize Date values from the entity to naive-local strings in the response', async () => {
      const dto = {
        startAt: '2025-07-01T09:00:00',
        endAt: '2025-07-01T17:00:00',
        isAvailable: false,
      };

      const savedOverride = createMockOverride({
        id: 'override-new',
        startAt: new Date(2025, 6, 1, 9, 0, 0) as unknown as string,
        endAt: new Date(2025, 6, 1, 17, 0, 0) as unknown as string,
        isAvailable: false,
      });

      overrideRepository.create!.mockReturnValue(savedOverride);
      overrideRepository.save!.mockResolvedValue(savedOverride);

      const result = await service.createOverride(calendarId, userId, dto);

      expect(result.startAt).toBe('2025-07-01T09:00:00');
      expect(result.endAt).toBe('2025-07-01T17:00:00');
    });

    it('should handle optional title as null', async () => {
      const dto = {
        startAt: '2025-07-01T09:00:00',
        endAt: '2025-07-01T17:00:00',
        isAvailable: false,
      };

      const savedOverride = createMockOverride({
        id: 'override-new',
        startAt: '2025-07-01T09:00:00',
        endAt: '2025-07-01T17:00:00',
        isAvailable: false,
        title: null,
      });

      overrideRepository.create!.mockReturnValue(savedOverride);
      overrideRepository.save!.mockResolvedValue(savedOverride);

      const result = await service.createOverride(calendarId, userId, dto);

      expect(result.title).toBeNull();
      expect(overrideRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ title: null }),
      );
    });
  });

  describe('updateOverride', () => {
    const calendarId = 'cal-1';
    const userId = 'user-1';

    it('should update fields and log audit', async () => {
      const existingOverride = createMockOverride({
        id: 'override-1',
        startAt: '2025-07-01T09:00:00',
        endAt: '2025-07-01T17:00:00',
        isAvailable: false,
        title: 'Day off',
      });

      const updatedOverride = createMockOverride({
        id: 'override-1',
        startAt: '2025-07-01T10:00:00',
        endAt: '2025-07-01T18:00:00',
        isAvailable: true,
        title: 'Adjusted hours',
      });

      overrideRepository.findOne!.mockResolvedValue(existingOverride);
      overrideRepository.save!.mockResolvedValue(updatedOverride);

      const result = await service.updateOverride(calendarId, 'override-1', userId, {
        startAt: '2025-07-01T10:00:00',
        endAt: '2025-07-01T18:00:00',
        isAvailable: true,
        title: 'Adjusted hours',
      });

      expect(result.startAt).toBe('2025-07-01T10:00:00');
      expect(result.endAt).toBe('2025-07-01T18:00:00');
      expect(result.isAvailable).toBe(true);
      expect(result.title).toBe('Adjusted hours');

      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: userId,
          actorType: ActorType.USER,
          eventType: EventTypes.CALENDAR_AVAILABILITY.OVERRIDE_UPDATED,
          resourceType: 'availability_override',
          resourceId: 'override-1',
          status: AuditStatus.SUCCESS,
          changes: expect.objectContaining({
            startAt: { old: '2025-07-01T09:00:00', new: '2025-07-01T10:00:00' },
            endAt: { old: '2025-07-01T17:00:00', new: '2025-07-01T18:00:00' },
            isAvailable: { old: false, new: true },
            title: { old: 'Day off', new: 'Adjusted hours' },
          }),
          metadata: { calendarId },
        }),
      );
    });

    it('should throw NotFoundException when override not found', async () => {
      overrideRepository.findOne!.mockResolvedValue(null);

      await expect(
        service.updateOverride(calendarId, 'nonexistent', userId, {
          title: 'New title',
        }),
      ).rejects.toThrow(new NotFoundException('Override not found'));

      expect(overrideRepository.save).not.toHaveBeenCalled();
      expect(mockAuditService.log).not.toHaveBeenCalled();
    });

    it('should not log audit when there are no actual changes', async () => {
      const existingOverride = createMockOverride({
        id: 'override-1',
        startAt: '2025-07-01T09:00:00',
        endAt: '2025-07-01T17:00:00',
        isAvailable: false,
        title: 'Day off',
      });

      overrideRepository.findOne!.mockResolvedValue(existingOverride);
      overrideRepository.save!.mockResolvedValue(existingOverride);

      await service.updateOverride(calendarId, 'override-1', userId, {
        isAvailable: false,
        title: 'Day off',
      });

      expect(overrideRepository.save).toHaveBeenCalled();
      expect(mockAuditService.log).not.toHaveBeenCalled();
    });

    it('should normalize Date values when computing the audit diff (pg runtime shape)', async () => {
      const existingOverride = createMockOverride({
        id: 'override-1',
        startAt: new Date(2025, 6, 1, 9, 0, 0) as unknown as string,
        endAt: new Date(2025, 6, 1, 17, 0, 0) as unknown as string,
        isAvailable: false,
        title: 'Day off',
      });

      const updatedOverride = createMockOverride({
        id: 'override-1',
        startAt: '2025-07-01T10:00:00',
        endAt: '2025-07-01T17:00:00',
        isAvailable: false,
        title: 'Day off',
      });

      overrideRepository.findOne!.mockResolvedValue(existingOverride);
      overrideRepository.save!.mockResolvedValue(updatedOverride);

      await service.updateOverride(calendarId, 'override-1', userId, {
        startAt: '2025-07-01T10:00:00',
      });

      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          changes: {
            startAt: { old: '2025-07-01T09:00:00', new: '2025-07-01T10:00:00' },
          },
        }),
      );
    });

    it('should not log audit when dto matches Date-shape entity values (no spurious diff)', async () => {
      const existingOverride = createMockOverride({
        id: 'override-1',
        startAt: new Date(2025, 6, 1, 9, 0, 0) as unknown as string,
        endAt: new Date(2025, 6, 1, 17, 0, 0) as unknown as string,
        isAvailable: false,
        title: 'Day off',
      });

      overrideRepository.findOne!.mockResolvedValue(existingOverride);
      overrideRepository.save!.mockResolvedValue(existingOverride);

      await service.updateOverride(calendarId, 'override-1', userId, {
        startAt: '2025-07-01T09:00:00',
        endAt: '2025-07-01T17:00:00',
      });

      expect(mockAuditService.log).not.toHaveBeenCalled();
    });

    it('should update isAvailable flag independently', async () => {
      const existingOverride = createMockOverride({
        id: 'override-1',
        startAt: '2025-07-01T09:00:00',
        endAt: '2025-07-01T17:00:00',
        isAvailable: false,
        title: 'Day off',
      });

      const updatedOverride = createMockOverride({
        id: 'override-1',
        startAt: '2025-07-01T09:00:00',
        endAt: '2025-07-01T17:00:00',
        isAvailable: true,
        title: 'Day off',
      });

      overrideRepository.findOne!.mockResolvedValue(existingOverride);
      overrideRepository.save!.mockResolvedValue(updatedOverride);

      const result = await service.updateOverride(calendarId, 'override-1', userId, {
        isAvailable: true,
      });

      expect(result.isAvailable).toBe(true);
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          changes: {
            isAvailable: { old: false, new: true },
          },
        }),
      );
    });
  });

  describe('deleteOverride', () => {
    const calendarId = 'cal-1';
    const userId = 'user-1';

    it('should delete override and log audit', async () => {
      const override = createMockOverride({
        id: 'override-1',
        title: 'Holiday block',
      });

      overrideRepository.findOne!.mockResolvedValue(override);
      overrideRepository.delete!.mockResolvedValue({ affected: 1 } as never);

      await service.deleteOverride(calendarId, 'override-1', userId);

      expect(overrideRepository.delete).toHaveBeenCalledWith('override-1');
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: userId,
          actorType: ActorType.USER,
          eventType: EventTypes.CALENDAR_AVAILABILITY.OVERRIDE_DELETED,
          resourceType: 'availability_override',
          resourceId: 'override-1',
          status: AuditStatus.SUCCESS,
          metadata: { calendarId, title: 'Holiday block' },
        }),
      );
    });

    it('should throw NotFoundException when override not found', async () => {
      overrideRepository.findOne!.mockResolvedValue(null);

      await expect(service.deleteOverride(calendarId, 'nonexistent', userId)).rejects.toThrow(
        new NotFoundException('Override not found'),
      );

      expect(overrideRepository.delete).not.toHaveBeenCalled();
      expect(mockAuditService.log).not.toHaveBeenCalled();
    });
  });

  describe('getOverridesInRange', () => {
    it('should return overrides within the given date range', async () => {
      const override1 = createMockOverride({
        startAt: '2025-07-10T09:00:00',
        endAt: '2025-07-10T17:00:00',
        isAvailable: false,
      });
      const override2 = createMockOverride({
        startAt: '2025-07-15T09:00:00',
        endAt: '2025-07-15T17:00:00',
        isAvailable: true,
      });

      overrideRepository.find!.mockResolvedValue([override1, override2]);

      const result = await service.getOverridesInRange(
        'cal-1',
        '2025-07-01T00:00:00',
        '2025-07-31T23:59:59',
      );

      expect(result).toHaveLength(2);
      expect(overrideRepository.find).toHaveBeenCalledWith({
        where: { calendar: { id: 'cal-1' } },
      });
    });

    it('should include all-day overrides overlapping the range', async () => {
      const allDay = createMockOverride({
        timeKind: AvailabilityOverrideTimeKind.ALL_DAY,
        startDate: '2025-07-14',
        endDate: '2025-07-16',
      });
      const outside = createMockOverride({
        timeKind: AvailabilityOverrideTimeKind.ALL_DAY,
        startDate: '2025-08-01',
        endDate: '2025-08-02',
      });

      overrideRepository.find!.mockResolvedValue([allDay, outside]);

      const result = await service.getOverridesInRange(
        'cal-1',
        '2025-07-15T00:00:00',
        '2025-07-15T23:59:59',
      );

      expect(result).toHaveLength(1);
      expect(result[0].startDate).toBe('2025-07-14');
    });

    it('should handle overlapping overrides', async () => {
      const overlapping1 = createMockOverride({
        startAt: '2025-07-09T14:00:00',
        endAt: '2025-07-10T10:00:00',
      });
      const overlapping2 = createMockOverride({
        startAt: '2025-07-10T08:00:00',
        endAt: '2025-07-10T18:00:00',
      });

      overrideRepository.find!.mockResolvedValue([overlapping1, overlapping2]);

      const result = await service.getOverridesInRange(
        'cal-1',
        '2025-07-10T00:00:00',
        '2025-07-10T23:59:59',
      );

      expect(result).toHaveLength(2);
      expect(result[0].startAt).toBe('2025-07-09T14:00:00');
      expect(result[1].startAt).toBe('2025-07-10T08:00:00');
    });

    it('should return empty array when no overrides match the range', async () => {
      overrideRepository.find!.mockResolvedValue([]);

      const result = await service.getOverridesInRange(
        'cal-1',
        '2025-01-01T00:00:00',
        '2025-01-31T23:59:59',
      );

      expect(result).toEqual([]);
    });
  });
});
