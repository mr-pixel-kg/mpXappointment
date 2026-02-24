import { createParamDecorator, ExecutionContext } from '@nestjs/common';

import { Calendar } from '../../modules/calendars/entities/calendar.entity';
import { CalendarMember } from '../../modules/calendars/entities/calendar-member.entity';

export interface ActiveCalendarData {
  calendar: Calendar;
  calendarMember: CalendarMember | null;
}

interface CalendarRequest {
  calendar?: Calendar;
  calendarMember?: CalendarMember | null;
}

type ActiveCalendarField = 'calendar' | 'calendarMember';

export const ActiveCalendar = createParamDecorator(
  (
    field: ActiveCalendarField | undefined,
    ctx: ExecutionContext,
  ): Calendar | CalendarMember | null | ActiveCalendarData | undefined => {
    const request = ctx.switchToHttp().getRequest<CalendarRequest>();

    if (field === 'calendar') {
      return request.calendar;
    }

    if (field === 'calendarMember') {
      return request.calendarMember ?? null;
    }

    return {
      calendar: request.calendar!,
      calendarMember: request.calendarMember ?? null,
    };
  },
);
