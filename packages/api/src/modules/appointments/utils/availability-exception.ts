import {
  BadRequestException,
  ConflictException,
  HttpException,
  ServiceUnavailableException,
} from '@nestjs/common';

import type { UnavailabilityReason } from '../../calendar-availability/calendar-availability.service';

export function toUnavailableException(reason?: UnavailabilityReason): HttpException {
  switch (reason) {
    case 'outside_schedule':
      return new BadRequestException('Selected time is outside calendar availability hours');
    case 'blocked_by_override':
      return new BadRequestException('Selected time is blocked by a calendar override');
    case 'existing_appointment':
      return new ConflictException('Time slot is already booked');
    case 'external_conflict':
      return new ConflictException('Time slot is blocked by an external calendar event');
    case 'external_check_failed':
      return new ServiceUnavailableException(
        'Could not verify external calendar availability, please try again',
      );
    case 'outside_booking_window':
      return new BadRequestException(
        'Selected time is outside the allowed booking window (lead time or horizon)',
      );
    default:
      return new BadRequestException('Selected time is not available');
  }
}
