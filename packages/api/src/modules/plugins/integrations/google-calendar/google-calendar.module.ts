import { Module } from '@nestjs/common';

import { GoogleOAuthController } from './controllers/google-oauth.controller';
import { GoogleAppointmentHandler } from './handlers/google-appointment.handler';
import { GoogleCalendarPlugin } from './google-calendar.plugin';
import { GoogleCalendarAvailabilityProvider } from './providers/google-availability.provider';
import { GoogleCalendarHealthProvider } from './providers/google-calendar-health.provider';
import { GoogleCalendarService } from './services/google-calendar.service';
import { GoogleAuthService } from './services/google-auth.service';

@Module({
  controllers: [GoogleOAuthController],
  providers: [
    GoogleAuthService,
    GoogleCalendarService,
    GoogleCalendarPlugin,
    GoogleAppointmentHandler,
    GoogleCalendarAvailabilityProvider,
    GoogleCalendarHealthProvider,
  ],
  exports: [GoogleCalendarService],
})
export class GoogleCalendarPluginModule {}
