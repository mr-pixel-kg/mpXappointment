import { BadRequestException, Injectable } from '@nestjs/common';

import { CalendarAvailabilityService } from '../../calendar-availability/calendar-availability.service';
import type { FreeIntervals } from '../../calendar-availability/services/availability-computation.service';
import { PublicAvailabilityResponseDto } from '../../calendars/dto/public-availability-response.dto';
import { Calendar } from '../../calendars/entities/calendar.entity';
import { resolveSchedulingPolicy } from '../../calendars/utils/resolve-scheduling-policy';
import type { FormSchema } from '../../forms/schema-validation/form-schema.types';
import { PublicGroupAvailabilityQueryDto } from '../dto/public-group-booking.dto';
import { GroupBookingLink } from '../entities/group-booking-link.entity';
import { GroupBookingLinksService } from '../group-booking-links.service';
import { resolveAllowedDurations } from '../utils/form-booking-mode';

const PREFERRED_DEFAULT_DURATION = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

type ParticipantFreeIntervals = FreeIntervals & { externalDataDegraded: boolean };

@Injectable()
export class GroupAvailabilityService {
  constructor(
    private readonly linksService: GroupBookingLinksService,
    private readonly availabilityService: CalendarAvailabilityService,
  ) {}

  allowedDurations(link: GroupBookingLink): number[] {
    return resolveAllowedDurations(link.hostCalendarForm.form.schema as FormSchema | null);
  }

  resolveSlotDuration(link: GroupBookingLink, requested: number | undefined): number {
    const allowed = this.allowedDurations(link);

    if (requested === undefined) {
      return allowed.includes(PREFERRED_DEFAULT_DURATION) ? PREFERRED_DEFAULT_DURATION : allowed[0];
    }

    if (!allowed.includes(requested)) {
      throw new BadRequestException(`slotDuration must be one of: ${allowed.join(', ')}`);
    }

    return requested;
  }

  async getPublicAvailability(
    token: string,
    query: PublicGroupAvailabilityQueryDto,
  ): Promise<PublicAvailabilityResponseDto> {
    const link = await this.linksService.findActiveByToken(token);
    const slotDuration = this.resolveSlotDuration(link, query.slotDuration);

    const hostAvailability = await this.availabilityService.getPublicAvailability(
      link.hostCalendarForm.id,
      { startDate: query.startDate, endDate: query.endDate, slotDuration },
    );

    if (hostAvailability.availableSlots.length === 0) {
      return hostAvailability;
    }

    const organizationId = link.hostCalendarForm.calendar.organization.id;
    const participantFree = await Promise.all(
      link.participants.map((participant) =>
        this.loadParticipantFreeIntervals(
          organizationId,
          participant.calendar,
          query.startDate,
          query.endDate,
        ),
      ),
    );

    const availableSlots = hostAvailability.availableSlots.filter((slot) => {
      const start = new Date(slot.start);
      const end = new Date(slot.end);
      return participantFree.every((free) => this.covers(free, start, end));
    });

    return {
      ...hostAvailability,
      availableSlots,
      externalDataDegraded:
        hostAvailability.externalDataDegraded ||
        participantFree.some((free) => free.externalDataDegraded),
    };
  }

  private async loadParticipantFreeIntervals(
    organizationId: string,
    calendar: Calendar,
    startDate: string,
    endDate: string,
  ): Promise<ParticipantFreeIntervals> {
    return this.availabilityService.getFreeIntervalsWithStatus({
      calendarId: calendar.id,
      organizationId,
      timezone: calendar.timezone,
      startDate: new Date(new Date(startDate).getTime() - DAY_MS),
      endDate: new Date(new Date(endDate).getTime() + DAY_MS),
      policy: resolveSchedulingPolicy(calendar, null),
    });
  }

  private covers(free: FreeIntervals, start: Date, end: Date): boolean {
    if (free.latestStart !== null && start > free.latestStart) {
      return false;
    }

    const startMs = start.getTime();
    const intervals = free.intervals;
    let low = 0;
    let high = intervals.length - 1;
    let candidate = -1;

    while (low <= high) {
      const mid = (low + high) >> 1;
      if (intervals[mid].start.getTime() <= startMs) {
        candidate = mid;
        low = mid + 1;
      } else {
        high = mid - 1;
      }
    }

    return candidate >= 0 && intervals[candidate].end.getTime() >= end.getTime();
  }
}
