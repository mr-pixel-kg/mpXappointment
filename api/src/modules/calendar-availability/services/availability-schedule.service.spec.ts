import { BadRequestException, Logger, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { createMockRepository, type MockRepository } from '../../../test/mocks';
import {
  resetCalendarFactory,
  createMockSchedule,
  resetAvailabilityScheduleFactory,
} from '../../../test/factories';
import { AuditService } from '../../audit/audit.service';
import { ActorType, AuditStatus, EventTypes } from '../../audit/constants/audit.constants';
import { DayOfWeek } from '../enums/day-of-week.enum';
import { AvailabilitySchedule } from '../entities/availability-schedule.entity';
import { AvailabilityScheduleService } from './availability-schedule.service';

jest.spyOn(Logger.prototype, 'debug').mockImplementation(() => undefined);

describe('AvailabilityScheduleService', () => {
  let service: AvailabilityScheduleService;
  let scheduleRepository: MockRepository<AvailabilitySchedule>;
  let mockAuditService: jest.Mocked<AuditService>;

  let mockQueryRunner: {
    connect: jest.Mock;
    startTransaction: jest.Mock;
    commitTransaction: jest.Mock;
    rollbackTransaction: jest.Mock;
    release: jest.Mock;
    manager: {
      delete: jest.Mock;
      create: jest.Mock;
      save: jest.Mock;
    };
  };

  beforeEach(async () => {
    resetCalendarFactory();
    resetAvailabilityScheduleFactory();

    scheduleRepository = createMockRepository<AvailabilitySchedule>();

    mockQueryRunner = {
      connect: jest.fn(),
      startTransaction: jest.fn(),
      commitTransaction: jest.fn(),
      rollbackTransaction: jest.fn(),
      release: jest.fn(),
      manager: {
        delete: jest.fn(),
        create: jest.fn(),
        save: jest.fn(),
      },
    };

    scheduleRepository.manager = {
      connection: {
        createQueryRunner: jest.fn().mockReturnValue(mockQueryRunner),
      },
    } as any;

    mockAuditService = {
      log: jest.fn(),
    } as unknown as jest.Mocked<AuditService>;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AvailabilityScheduleService,
        { provide: getRepositoryToken(AvailabilitySchedule), useValue: scheduleRepository },
        { provide: AuditService, useValue: mockAuditService },
      ],
    }).compile();

    service = module.get<AvailabilityScheduleService>(AvailabilityScheduleService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getSchedules', () => {
    it('should return schedules ordered by dayOfWeek and startTime', async () => {
      const schedule1 = createMockSchedule({
        dayOfWeek: DayOfWeek.MONDAY,
        startTime: '09:00:00',
        endTime: '12:00:00',
      });
      const schedule2 = createMockSchedule({
        dayOfWeek: DayOfWeek.MONDAY,
        startTime: '13:00:00',
        endTime: '17:00:00',
      });

      scheduleRepository.find!.mockResolvedValue([schedule1, schedule2]);

      const result = await service.getSchedules('cal-1');

      expect(result).toHaveLength(2);
      expect(result[0].startTime).toBe('09:00');
      expect(result[1].startTime).toBe('13:00');
      expect(scheduleRepository.find).toHaveBeenCalledWith({
        where: { calendar: { id: 'cal-1' } },
        order: { dayOfWeek: 'ASC', startTime: 'ASC' },
      });
    });

    it('should return empty array when no schedules exist', async () => {
      scheduleRepository.find!.mockResolvedValue([]);

      const result = await service.getSchedules('cal-1');

      expect(result).toEqual([]);
    });
  });

  describe('createSchedule', () => {
    const calendarId = 'cal-1';
    const userId = 'user-1';

    it('should create a valid schedule and log audit', async () => {
      const dto = {
        dayOfWeek: DayOfWeek.TUESDAY,
        startTime: '09:00',
        endTime: '17:00',
      };

      const savedSchedule = createMockSchedule({
        id: 'schedule-new',
        dayOfWeek: DayOfWeek.TUESDAY,
        startTime: '09:00:00',
        endTime: '17:00:00',
      });

      scheduleRepository.create!.mockReturnValue(savedSchedule);
      scheduleRepository.save!.mockResolvedValue(savedSchedule);

      const result = await service.createSchedule(calendarId, userId, dto);

      expect(result.id).toBe('schedule-new');
      expect(result.dayOfWeek).toBe(DayOfWeek.TUESDAY);
      expect(result.startTime).toBe('09:00');
      expect(result.endTime).toBe('17:00');

      expect(scheduleRepository.create).toHaveBeenCalledWith({
        calendar: { id: calendarId },
        dayOfWeek: DayOfWeek.TUESDAY,
        startTime: '09:00',
        endTime: '17:00',
      });

      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: userId,
          actorType: ActorType.USER,
          eventType: EventTypes.CALENDAR_AVAILABILITY.SCHEDULE_CREATED,
          resourceType: 'availability_schedule',
          resourceId: 'schedule-new',
          status: AuditStatus.SUCCESS,
          metadata: { calendarId, dayOfWeek: DayOfWeek.TUESDAY },
        }),
      );
    });

    it('should throw BadRequestException for invalid time format', async () => {
      const dto = {
        dayOfWeek: DayOfWeek.MONDAY,
        startTime: '9:00',
        endTime: '17:00',
      };

      await expect(service.createSchedule(calendarId, userId, dto)).rejects.toThrow(
        new BadRequestException('Invalid time format. Use HH:mm'),
      );

      expect(scheduleRepository.create).not.toHaveBeenCalled();
      expect(mockAuditService.log).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException when startTime >= endTime', async () => {
      const dto = {
        dayOfWeek: DayOfWeek.MONDAY,
        startTime: '17:00',
        endTime: '09:00',
      };

      await expect(service.createSchedule(calendarId, userId, dto)).rejects.toThrow(
        new BadRequestException('endTime must be greater than startTime'),
      );

      expect(scheduleRepository.create).not.toHaveBeenCalled();
      expect(mockAuditService.log).not.toHaveBeenCalled();
    });
  });

  describe('deleteSchedule', () => {
    const calendarId = 'cal-1';
    const userId = 'user-1';

    it('should delete schedule and log audit', async () => {
      const schedule = createMockSchedule({
        id: 'schedule-1',
        dayOfWeek: DayOfWeek.FRIDAY,
      });

      scheduleRepository.findOne!.mockResolvedValue(schedule);
      scheduleRepository.delete!.mockResolvedValue({ affected: 1 } as never);

      await service.deleteSchedule(calendarId, 'schedule-1', userId);

      expect(scheduleRepository.delete).toHaveBeenCalledWith('schedule-1');
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: userId,
          actorType: ActorType.USER,
          eventType: EventTypes.CALENDAR_AVAILABILITY.SCHEDULE_DELETED,
          resourceType: 'availability_schedule',
          resourceId: 'schedule-1',
          status: AuditStatus.SUCCESS,
          metadata: { calendarId, dayOfWeek: DayOfWeek.FRIDAY },
        }),
      );
    });

    it('should throw NotFoundException when schedule not found', async () => {
      scheduleRepository.findOne!.mockResolvedValue(null);

      await expect(service.deleteSchedule(calendarId, 'nonexistent', userId)).rejects.toThrow(
        new NotFoundException('Schedule not found'),
      );

      expect(scheduleRepository.delete).not.toHaveBeenCalled();
      expect(mockAuditService.log).not.toHaveBeenCalled();
    });
  });

  describe('bulkSetSchedules', () => {
    const calendarId = 'cal-1';
    const userId = 'user-1';

    it('should delete all existing schedules and create new ones in a transaction', async () => {
      const dto = {
        schedules: [
          { dayOfWeek: DayOfWeek.MONDAY, startTime: '09:00', endTime: '17:00' },
          { dayOfWeek: DayOfWeek.TUESDAY, startTime: '09:00', endTime: '17:00' },
        ],
      };

      const savedSchedules = [
        createMockSchedule({
          id: 's-1',
          dayOfWeek: DayOfWeek.MONDAY,
          startTime: '09:00:00',
          endTime: '17:00:00',
        }),
        createMockSchedule({
          id: 's-2',
          dayOfWeek: DayOfWeek.TUESDAY,
          startTime: '09:00:00',
          endTime: '17:00:00',
        }),
      ];

      mockQueryRunner.manager.create
        .mockReturnValueOnce(savedSchedules[0])
        .mockReturnValueOnce(savedSchedules[1]);
      mockQueryRunner.manager.save.mockResolvedValue(savedSchedules);

      const result = await service.bulkSetSchedules(calendarId, userId, dto);

      expect(mockQueryRunner.connect).toHaveBeenCalled();
      expect(mockQueryRunner.startTransaction).toHaveBeenCalled();
      expect(mockQueryRunner.manager.delete).toHaveBeenCalledWith(AvailabilitySchedule, {
        calendar: { id: calendarId },
      });
      expect(mockQueryRunner.manager.create).toHaveBeenCalledTimes(2);
      expect(mockQueryRunner.manager.save).toHaveBeenCalled();
      expect(mockQueryRunner.commitTransaction).toHaveBeenCalled();
      expect(mockQueryRunner.release).toHaveBeenCalled();

      expect(result).toHaveLength(2);
      expect(result[0].dayOfWeek).toBe(DayOfWeek.MONDAY);
      expect(result[1].dayOfWeek).toBe(DayOfWeek.TUESDAY);
    });

    it('should validate each schedule before running transaction', async () => {
      const dto = {
        schedules: [
          { dayOfWeek: DayOfWeek.MONDAY, startTime: '09:00', endTime: '17:00' },
          { dayOfWeek: DayOfWeek.TUESDAY, startTime: '18:00', endTime: '09:00' },
        ],
      };

      await expect(service.bulkSetSchedules(calendarId, userId, dto)).rejects.toThrow(
        new BadRequestException('endTime must be greater than startTime'),
      );

      expect(mockQueryRunner.connect).not.toHaveBeenCalled();
    });

    it('should rollback transaction on error', async () => {
      const dto = {
        schedules: [{ dayOfWeek: DayOfWeek.MONDAY, startTime: '09:00', endTime: '17:00' }],
      };

      const schedule = createMockSchedule({ id: 's-1' });
      mockQueryRunner.manager.create.mockReturnValue(schedule);
      mockQueryRunner.manager.save.mockRejectedValue(new Error('DB error'));

      await expect(service.bulkSetSchedules(calendarId, userId, dto)).rejects.toThrow('DB error');

      expect(mockQueryRunner.rollbackTransaction).toHaveBeenCalled();
      expect(mockQueryRunner.release).toHaveBeenCalled();
      expect(mockQueryRunner.commitTransaction).not.toHaveBeenCalled();
      expect(mockAuditService.log).not.toHaveBeenCalled();
    });

    it('should clear all schedules when given empty array', async () => {
      const dto = { schedules: [] };

      mockQueryRunner.manager.save.mockResolvedValue([]);

      const result = await service.bulkSetSchedules(calendarId, userId, dto);

      expect(result).toEqual([]);
      expect(mockQueryRunner.manager.delete).toHaveBeenCalledWith(AvailabilitySchedule, {
        calendar: { id: calendarId },
      });
      expect(mockQueryRunner.manager.create).not.toHaveBeenCalled();
      expect(mockQueryRunner.commitTransaction).toHaveBeenCalled();

      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          metadata: { calendarId, scheduleCount: 0 },
        }),
      );
    });

    it('should create multiple schedules for the same day', async () => {
      const dto = {
        schedules: [
          { dayOfWeek: DayOfWeek.WEDNESDAY, startTime: '08:00', endTime: '12:00' },
          { dayOfWeek: DayOfWeek.WEDNESDAY, startTime: '13:00', endTime: '17:00' },
        ],
      };

      const savedSchedules = [
        createMockSchedule({
          id: 's-1',
          dayOfWeek: DayOfWeek.WEDNESDAY,
          startTime: '08:00:00',
          endTime: '12:00:00',
        }),
        createMockSchedule({
          id: 's-2',
          dayOfWeek: DayOfWeek.WEDNESDAY,
          startTime: '13:00:00',
          endTime: '17:00:00',
        }),
      ];

      mockQueryRunner.manager.create
        .mockReturnValueOnce(savedSchedules[0])
        .mockReturnValueOnce(savedSchedules[1]);
      mockQueryRunner.manager.save.mockResolvedValue(savedSchedules);

      const result = await service.bulkSetSchedules(calendarId, userId, dto);

      expect(result).toHaveLength(2);
      expect(result[0].startTime).toBe('08:00');
      expect(result[1].startTime).toBe('13:00');
    });

    it('should log audit with schedule count after bulk set', async () => {
      const dto = {
        schedules: [
          { dayOfWeek: DayOfWeek.MONDAY, startTime: '09:00', endTime: '17:00' },
          { dayOfWeek: DayOfWeek.FRIDAY, startTime: '10:00', endTime: '16:00' },
          { dayOfWeek: DayOfWeek.SATURDAY, startTime: '10:00', endTime: '14:00' },
        ],
      };

      const savedSchedules = [
        createMockSchedule({ id: 's-1', dayOfWeek: DayOfWeek.MONDAY }),
        createMockSchedule({ id: 's-2', dayOfWeek: DayOfWeek.FRIDAY }),
        createMockSchedule({ id: 's-3', dayOfWeek: DayOfWeek.SATURDAY }),
      ];

      mockQueryRunner.manager.create
        .mockReturnValueOnce(savedSchedules[0])
        .mockReturnValueOnce(savedSchedules[1])
        .mockReturnValueOnce(savedSchedules[2]);
      mockQueryRunner.manager.save.mockResolvedValue(savedSchedules);

      await service.bulkSetSchedules(calendarId, userId, dto);

      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: userId,
          actorType: ActorType.USER,
          eventType: EventTypes.CALENDAR_AVAILABILITY.SCHEDULES_BULK_SET,
          resourceType: 'availability_schedule',
          resourceId: calendarId,
          status: AuditStatus.SUCCESS,
          metadata: { calendarId, scheduleCount: 3 },
        }),
      );
    });

    it('should handle a single schedule in bulk set', async () => {
      const dto = {
        schedules: [{ dayOfWeek: DayOfWeek.THURSDAY, startTime: '10:00', endTime: '15:00' }],
      };

      const savedSchedule = createMockSchedule({
        id: 's-1',
        dayOfWeek: DayOfWeek.THURSDAY,
        startTime: '10:00:00',
        endTime: '15:00:00',
      });

      mockQueryRunner.manager.create.mockReturnValue(savedSchedule);
      mockQueryRunner.manager.save.mockResolvedValue([savedSchedule]);

      const result = await service.bulkSetSchedules(calendarId, userId, dto);

      expect(result).toHaveLength(1);
      expect(result[0].dayOfWeek).toBe(DayOfWeek.THURSDAY);
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          metadata: { calendarId, scheduleCount: 1 },
        }),
      );
    });

    it('should reject batch with invalid schedule in it', async () => {
      const dto = {
        schedules: [
          { dayOfWeek: DayOfWeek.MONDAY, startTime: '09:00', endTime: '17:00' },
          { dayOfWeek: DayOfWeek.TUESDAY, startTime: 'invalid', endTime: '17:00' },
        ],
      };

      await expect(service.bulkSetSchedules(calendarId, userId, dto)).rejects.toThrow(
        new BadRequestException('Invalid time format. Use HH:mm'),
      );

      expect(mockQueryRunner.connect).not.toHaveBeenCalled();
      expect(mockAuditService.log).not.toHaveBeenCalled();
    });
  });
});
