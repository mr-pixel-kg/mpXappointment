import { BadRequestException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';

import {
  createMockCalendar,
  createMockCalendarForm,
  createMockForm,
  createMockGroupBookingLink,
  createMockGroupBookingLinkParticipant,
  createMockOrganization,
  resetGroupBookingLinkFactory,
  TIMED_FORM_SCHEMA,
} from '../../../test/factories';
import { CalendarAvailabilityService } from '../../calendar-availability/calendar-availability.service';
import type { PublicAvailabilityResponseDto } from '../../calendars/dto/public-availability-response.dto';
import type { Calendar } from '../../calendars/entities/calendar.entity';
import { GroupBookingLinksService } from '../group-booking-links.service';
import { GroupAvailabilityService } from './group-availability.service';

const POLICY = {
  bufferBeforeMin: 0,
  bufferAfterMin: 0,
  minBookingNoticeMin: 0,
  maxAdvanceBookingDays: null,
  allowCancellation: true,
  cancellationCutoffMin: null,
};

const slot = (start: string, end: string) => ({ date: start.slice(0, 10), start, end });

const hostResponse = (
  slots: ReturnType<typeof slot>[],
  externalDataDegraded = false,
): PublicAvailabilityResponseDto => ({
  calendar: { id: 'host', name: 'Host', slug: 'host' },
  startDate: '2030-01-07',
  endDate: '2030-01-07',
  slotDuration: 30,
  weeklySchedule: [],
  availableSlots: slots,
  policy: POLICY,
  externalDataDegraded,
});

const free = (
  intervals: [string, string][],
  options: { latestStart?: string; externalDataDegraded?: boolean } = {},
) => ({
  intervals: intervals.map(([start, end]) => ({ start: new Date(start), end: new Date(end) })),
  latestStart: options.latestStart ? new Date(options.latestStart) : null,
  externalDataDegraded: options.externalDataDegraded ?? false,
});

describe('GroupAvailabilityService', () => {
  let service: GroupAvailabilityService;
  let linksService: { findActiveByToken: jest.Mock };
  let availabilityService: {
    getPublicAvailability: jest.Mock;
    getFreeIntervalsWithStatus: jest.Mock;
  };

  const organization = createMockOrganization();

  const buildLink = (
    participants: Calendar[],
    schema: Record<string, unknown> = TIMED_FORM_SCHEMA,
  ) =>
    createMockGroupBookingLink({
      organization,
      hostCalendarForm: createMockCalendarForm({
        calendar: createMockCalendar({ organization }),
        form: createMockForm({ schema }),
        bufferBeforeMin: 30,
      }),
      participants: participants.map((calendar, position) =>
        createMockGroupBookingLinkParticipant(calendar, position),
      ),
    });

  beforeEach(async () => {
    resetGroupBookingLinkFactory();
    linksService = { findActiveByToken: jest.fn() };
    availabilityService = {
      getPublicAvailability: jest.fn(),
      getFreeIntervalsWithStatus: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GroupAvailabilityService,
        { provide: GroupBookingLinksService, useValue: linksService },
        { provide: CalendarAvailabilityService, useValue: availabilityService },
      ],
    }).compile();

    service = module.get(GroupAvailabilityService);
  });

  it('keeps only host slots that every participant can fully cover', async () => {
    const anna = createMockCalendar({ organization, timezone: 'America/New_York' });
    const ben = createMockCalendar({ organization });
    linksService.findActiveByToken.mockResolvedValue(buildLink([anna, ben]));
    availabilityService.getPublicAvailability.mockResolvedValue(
      hostResponse([
        slot('2030-01-07T14:00:00.000Z', '2030-01-07T14:30:00.000Z'),
        slot('2030-01-07T14:30:00.000Z', '2030-01-07T15:00:00.000Z'),
        slot('2030-01-07T15:00:00.000Z', '2030-01-07T15:30:00.000Z'),
        slot('2030-01-07T16:00:00.000Z', '2030-01-07T16:30:00.000Z'),
      ]),
    );
    availabilityService.getFreeIntervalsWithStatus
      .mockResolvedValueOnce(
        free([
          ['2030-01-07T14:00:00.000Z', '2030-01-07T15:15:00.000Z'],
          ['2030-01-07T16:00:00.000Z', '2030-01-07T17:00:00.000Z'],
        ]),
      )
      .mockResolvedValueOnce(free([['2030-01-07T14:30:00.000Z', '2030-01-07T18:00:00.000Z']]));

    const result = await service.getPublicAvailability('token', {
      startDate: '2030-01-07',
      endDate: '2030-01-07',
    });

    expect(result.availableSlots.map((s) => s.start)).toEqual([
      '2030-01-07T14:30:00.000Z',
      '2030-01-07T16:00:00.000Z',
    ]);
    expect(result.externalDataDegraded).toBe(false);
  });

  it('computes participants with their own calendar policy, timezone and a padded range', async () => {
    const anna = createMockCalendar({
      organization,
      timezone: 'America/New_York',
      bufferBeforeMin: 5,
    });
    const link = buildLink([anna]);
    linksService.findActiveByToken.mockResolvedValue(link);
    availabilityService.getPublicAvailability.mockResolvedValue(
      hostResponse([slot('2030-01-07T14:00:00.000Z', '2030-01-07T14:30:00.000Z')]),
    );
    availabilityService.getFreeIntervalsWithStatus.mockResolvedValue(free([]));

    await service.getPublicAvailability('token', {
      startDate: '2030-01-07',
      endDate: '2030-01-08',
      slotDuration: 30,
    });

    expect(availabilityService.getPublicAvailability).toHaveBeenCalledWith(
      link.hostCalendarForm.id,
      { startDate: '2030-01-07', endDate: '2030-01-08', slotDuration: 30 },
    );
    expect(availabilityService.getFreeIntervalsWithStatus).toHaveBeenCalledWith({
      calendarId: anna.id,
      organizationId: organization.id,
      timezone: 'America/New_York',
      startDate: new Date('2030-01-06T00:00:00.000Z'),
      endDate: new Date('2030-01-09T00:00:00.000Z'),
      policy: expect.objectContaining({ bufferBeforeMin: 5 }),
    });
  });

  it('rejects host slots that start after a participant booking horizon', async () => {
    linksService.findActiveByToken.mockResolvedValue(
      buildLink([createMockCalendar({ organization })]),
    );
    availabilityService.getPublicAvailability.mockResolvedValue(
      hostResponse([
        slot('2030-01-07T09:00:00.000Z', '2030-01-07T09:30:00.000Z'),
        slot('2030-01-08T09:00:00.000Z', '2030-01-08T09:30:00.000Z'),
      ]),
    );
    availabilityService.getFreeIntervalsWithStatus.mockResolvedValue(
      free([['2030-01-07T00:00:00.000Z', '2030-01-09T00:00:00.000Z']], {
        latestStart: '2030-01-07T23:59:59.000Z',
      }),
    );

    const result = await service.getPublicAvailability('token', {
      startDate: '2030-01-07',
      endDate: '2030-01-08',
    });

    expect(result.availableSlots.map((s) => s.start)).toEqual(['2030-01-07T09:00:00.000Z']);
  });

  it('reports degraded external data when any participant provider failed', async () => {
    linksService.findActiveByToken.mockResolvedValue(
      buildLink([createMockCalendar({ organization }), createMockCalendar({ organization })]),
    );
    availabilityService.getPublicAvailability.mockResolvedValue(
      hostResponse([slot('2030-01-07T09:00:00.000Z', '2030-01-07T09:30:00.000Z')]),
    );
    availabilityService.getFreeIntervalsWithStatus
      .mockResolvedValueOnce(free([['2030-01-07T09:00:00.000Z', '2030-01-07T10:00:00.000Z']]))
      .mockResolvedValueOnce(
        free([['2030-01-07T09:00:00.000Z', '2030-01-07T10:00:00.000Z']], {
          externalDataDegraded: true,
        }),
      );

    const result = await service.getPublicAvailability('token', {
      startDate: '2030-01-07',
      endDate: '2030-01-07',
    });

    expect(result.availableSlots).toHaveLength(1);
    expect(result.externalDataDegraded).toBe(true);
  });

  it('skips participant lookups when the host has no free slots', async () => {
    linksService.findActiveByToken.mockResolvedValue(
      buildLink([createMockCalendar({ organization })]),
    );
    availabilityService.getPublicAvailability.mockResolvedValue(hostResponse([]));

    const result = await service.getPublicAvailability('token', {
      startDate: '2030-01-07',
      endDate: '2030-01-07',
    });

    expect(result.availableSlots).toEqual([]);
    expect(availabilityService.getFreeIntervalsWithStatus).not.toHaveBeenCalled();
  });

  it('rejects a slot duration the host form does not offer', async () => {
    linksService.findActiveByToken.mockResolvedValue(
      buildLink([createMockCalendar({ organization })]),
    );

    await expect(
      service.getPublicAvailability('token', {
        startDate: '2030-01-07',
        endDate: '2030-01-07',
        slotDuration: 25,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(availabilityService.getPublicAvailability).not.toHaveBeenCalled();
  });

  it('defaults to the shortest offered duration when 30 minutes is not offered', async () => {
    const schema = {
      steps: [
        {
          id: 'when',
          type: 'template',
          templateType: 'DateTimeSelect',
          fields: [
            {
              id: 'duration',
              options: [
                { value: '60', label: '1h' },
                { value: '45', label: '45m' },
              ],
            },
          ],
        },
      ],
    };
    const link = buildLink([createMockCalendar({ organization })], schema);
    linksService.findActiveByToken.mockResolvedValue(link);
    availabilityService.getPublicAvailability.mockResolvedValue(hostResponse([]));

    await service.getPublicAvailability('token', {
      startDate: '2030-01-07',
      endDate: '2030-01-07',
    });

    expect(availabilityService.getPublicAvailability).toHaveBeenCalledWith(
      link.hostCalendarForm.id,
      expect.objectContaining({ slotDuration: 45 }),
    );
  });
});
