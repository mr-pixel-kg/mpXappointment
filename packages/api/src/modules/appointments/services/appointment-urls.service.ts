import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { AppConfig } from '../../../config/app.config';
import type { Appointment } from '../entities/appointment.entity';

const FALLBACK_BASE_URL = 'http://localhost:5173';

@Injectable()
export class AppointmentUrlsService {
  private readonly appConfig: AppConfig;

  constructor(configService: ConfigService) {
    this.appConfig = configService.getOrThrow<AppConfig>('app');
  }

  bookingBaseUrl(appointment: Pick<Appointment, 'bookingInstance'>): string {
    return (
      appointment.bookingInstance?.baseUrl || this.appConfig.API_DASHBOARD_URL || FALLBACK_BASE_URL
    );
  }

  dashboardBaseUrl(): string {
    return this.appConfig.API_DASHBOARD_URL || FALLBACK_BASE_URL;
  }

  dashboardCalendarUrl(calendar: { slug: string; organization: { slug: string } }): string {
    return `${this.dashboardBaseUrl()}/organizations/${calendar.organization.slug}/calendars/${calendar.slug}/appointments`;
  }

  confirmationUrl(appointment: Pick<Appointment, 'bookingInstance'>, token: string): string {
    return `${this.bookingBaseUrl(appointment)}/confirm/${token}`;
  }

  cancellationUrl(appointment: Pick<Appointment, 'bookingInstance'>, token: string): string {
    return `${this.bookingBaseUrl(appointment)}/cancel/${token}`;
  }

  templateContext(
    appointment: Appointment,
  ): { organizationId: string; formId?: string } | undefined {
    const organizationId = appointment.calendar?.organization?.id;
    if (!organizationId) return undefined;
    return { organizationId, formId: appointment.formSubmission?.calendarForm?.form?.id };
  }
}
