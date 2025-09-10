import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Calendar } from '../entities/calendar.entity';

export const CurrentCalendar = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): Calendar => {
    const request = ctx.switchToHttp().getRequest();
    return request.calendar;
  },
);
