import { createParamDecorator, ExecutionContext } from '@nestjs/common';

import { Calendar } from '../../modules/calendars/entities/calendar.entity';
import { CalendarMember } from '../../modules/calendars/entities/calendar-member.entity';
import { CalendarRole } from '../enums/calendar-role.enum';

export interface ActiveCalendarData {
  calendar: Calendar;
  calendarMember: CalendarMember | null;
  accessRole: CalendarRole | null;
}

interface CalendarRequest {
  calendar?: Calendar;
  calendarMember?: CalendarMember | null;
  calendarAccessRole?: CalendarRole;
}

type ActiveCalendarField = 'calendar' | 'calendarMember' | 'accessRole';

export const ActiveCalendar = createParamDecorator(
  (
    field: ActiveCalendarField | undefined,
    ctx: ExecutionContext,
  ): Calendar | CalendarMember | CalendarRole | null | ActiveCalendarData | undefined => {
    const request = ctx.switchToHttp().getRequest<CalendarRequest>();

    if (field === 'calendar') {
      return request.calendar;
    }

    if (field === 'calendarMember') {
      return request.calendarMember ?? null;
    }

    if (field === 'accessRole') {
      return request.calendarAccessRole ?? null;
    }

    return {
      calendar: request.calendar!,
      calendarMember: request.calendarMember ?? null,
      accessRole: request.calendarAccessRole ?? null,
    };
  },
);
