import { BullModule, InjectQueue } from '@nestjs/bullmq';
import { forwardRef, Logger, Module, OnModuleInit } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Queue } from 'bullmq';

import { QueueRegistry } from '../../queue/queue.registry';
import { REGISTERED_QUEUES } from '../../queue/registered-queues';
import { BookingInstance } from '../booking-registry/entities/booking-instance.entity';
import { CalendarAvailabilityModule } from '../calendar-availability/calendar-availability.module';
import { CalendarsModule } from '../calendars/calendars.module';
import { FormSubmission } from '../forms/entities/form-submission.entity';
import { PluginsModule } from '../plugins/plugins.module';
import { AppointmentsController } from './appointments.controller';
import { AppointmentsService } from './appointments.service';
import { Appointment } from './entities/appointment.entity';
import { AppointmentCancellationToken } from './entities/appointment-cancellation-token.entity';
import { AppointmentConfirmationToken } from './entities/appointment-confirmation-token.entity';
import { AppointmentOutbox } from './entities/appointment-outbox.entity';
import { AppointmentSyncProcessor } from './processors/appointment-sync.processor';
import { AppointmentEventDataBuilder } from './services/appointment-event-data.builder';
import { AppointmentNotificationsService } from './services/appointment-notifications.service';
import {
  APPOINTMENT_SYNC_JOB_OPTIONS,
  AppointmentOutboxService,
} from './services/appointment-outbox.service';
import { AppointmentUrlsService } from './services/appointment-urls.service';
import { BookingLockService } from './services/booking-lock.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Appointment,
      AppointmentConfirmationToken,
      AppointmentCancellationToken,
      AppointmentOutbox,
      FormSubmission,
      BookingInstance,
    ]),
    BullModule.registerQueue({
      name: REGISTERED_QUEUES.APPOINTMENT_SYNC.name,
      defaultJobOptions: APPOINTMENT_SYNC_JOB_OPTIONS,
    }),
    forwardRef(() => CalendarAvailabilityModule),
    forwardRef(() => CalendarsModule),
    forwardRef(() => PluginsModule),
  ],
  controllers: [AppointmentsController],
  providers: [
    AppointmentsService,
    AppointmentUrlsService,
    AppointmentEventDataBuilder,
    AppointmentNotificationsService,
    AppointmentOutboxService,
    AppointmentSyncProcessor,
    BookingLockService,
  ],
  exports: [
    AppointmentsService,
    AppointmentUrlsService,
    AppointmentEventDataBuilder,
    AppointmentOutboxService,
    BookingLockService,
    TypeOrmModule,
  ],
})
export class AppointmentsModule implements OnModuleInit {
  private readonly logger = new Logger(AppointmentsModule.name);

  constructor(
    private readonly queueRegistry: QueueRegistry,
    private readonly outboxService: AppointmentOutboxService,
    @InjectQueue(REGISTERED_QUEUES.APPOINTMENT_SYNC.name) private readonly syncQueue: Queue,
  ) {}

  async onModuleInit(): Promise<void> {
    this.queueRegistry.register(
      REGISTERED_QUEUES.APPOINTMENT_SYNC.name,
      REGISTERED_QUEUES.APPOINTMENT_SYNC.description,
      this.syncQueue,
    );

    try {
      await this.outboxService.scheduleSweep();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      this.logger.warn(`Could not schedule appointment sync sweep: ${message}`);
    }
  }
}
