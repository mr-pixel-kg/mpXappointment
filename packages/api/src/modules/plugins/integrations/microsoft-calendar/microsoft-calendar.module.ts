import { Module } from '@nestjs/common';

import { MicrosoftOAuthController } from './controllers/microsoft-oauth.controller';
import { MicrosoftAppointmentHandler } from './handlers/microsoft-appointment.handler';
import { MicrosoftCalendarPlugin } from './microsoft-calendar.plugin';
import { MicrosoftCalendarAvailabilityProvider } from './providers/microsoft-availability.provider';
import { MicrosoftCalendarHealthProvider } from './providers/microsoft-calendar-health.provider';
import { MicrosoftGraphService } from './services/microsoft-graph.service';
import { MsalService } from './services/msal.service';

@Module({
  controllers: [MicrosoftOAuthController],
  providers: [
    MsalService,
    MicrosoftGraphService,
    MicrosoftCalendarPlugin,
    MicrosoftAppointmentHandler,
    MicrosoftCalendarAvailabilityProvider,
    MicrosoftCalendarHealthProvider,
  ],
  exports: [MicrosoftGraphService],
})
export class MicrosoftCalendarPluginModule {}
