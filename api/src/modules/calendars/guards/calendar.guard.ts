import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { CalendarsService } from '@/modules/calendars/calendars.service';

@Injectable()
export class CalendarGuard implements CanActivate {
  constructor(private readonly calendarsService: CalendarsService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const calendarId = request.params.calendarId;

    if (!calendarId) {
      return true;
    }

    const calendar = await this.calendarsService.findById(calendarId);
    if (!calendar) {
      throw new ForbiddenException();
    }

    request.calendar = calendar;
    return true;
  }
}
