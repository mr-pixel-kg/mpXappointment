import * as ews from 'ews-javascript-api';
import { PluginLogger } from '@/plugin-system/core/interfaces/plugin.interface';
import { ExchangeConnectionService } from './exchange-connection.service';
import { ExchangeConflictService } from './exchange-conflict.service';
import { ExchangeMapper } from '../utils/exchange-mapper.util';
import { KERIO_ERROR_CODES } from '../constants/kerio.constants';

export interface AvailabilitySlot {
  start: Date;
  end: Date;
  status: 'free' | 'busy' | 'tentative' | 'out-of-office';
  subject?: string;
}

export class ExchangeAvailabilityService {
  constructor(
    private readonly connectionService: ExchangeConnectionService,
    private readonly conflictService: ExchangeConflictService,
    private readonly logger: PluginLogger,
  ) {}

  async checkAvailability(
    fromDate: Date,
    toDate: Date,
    userEmail: string,
    includePrivate: boolean = false,
    includeTentative: boolean = true,
  ): Promise<AvailabilitySlot[]> {
    if (!this.connectionService.isInitialized()) {
      throw new Error('Connection service not initialized');
    }

    return this.connectionService.executeWithRetry(
      async () =>
        this.performAvailabilityCheck(
          fromDate,
          toDate,
          userEmail,
          includePrivate,
          includeTentative,
        ),
      'availability',
    );
  }

  async isTimeSlotAvailable(
    startTime: Date,
    endTime: Date,
    userEmail: string,
  ): Promise<boolean> {
    if (!this.connectionService.isInitialized()) {
      throw new Error('Connection service not initialized');
    }

    try {
      return await this.conflictService.isUserAvailable(
        userEmail,
        startTime,
        endTime,
      );
    } catch (error) {
      this.logger.error('Failed to check time slot availability', error);
      throw new Error(
        `${KERIO_ERROR_CODES.CONNECTION_FAILED}: ${error.message}`,
      );
    }
  }

  async findNextAvailableSlot(
    afterTime: Date,
    durationMinutes: number,
    userEmail: string,
    searchWindowHours: number = 24,
  ): Promise<Date | null> {
    if (!this.connectionService.isInitialized()) {
      throw new Error('Connection service not initialized');
    }

    try {
      return await this.conflictService.findNextAvailableSlot(
        userEmail,
        afterTime,
        durationMinutes,
        searchWindowHours,
      );
    } catch (error) {
      this.logger.error('Failed to find next available slot', error);
      throw new Error(
        `${KERIO_ERROR_CODES.CONNECTION_FAILED}: ${error.message}`,
      );
    }
  }

  async getAvailabilitySummary(
    fromDate: Date,
    toDate: Date,
    userEmail: string,
  ): Promise<{
    totalTimeHours: number;
    busyTimeHours: number;
    freeTimeHours: number;
    utilizationPercentage: number;
    busySlots: AvailabilitySlot[];
  }> {
    if (!this.connectionService.isInitialized()) {
      throw new Error('Connection service not initialized');
    }

    try {
      const busySlots = await this.checkAvailability(
        fromDate,
        toDate,
        userEmail,
        false,
        true,
      );

      const totalTimeMs = toDate.getTime() - fromDate.getTime();
      const totalTimeHours = totalTimeMs / (1000 * 60 * 60);

      let busyTimeMs = 0;
      for (const slot of busySlots) {
        const slotDurationMs = slot.end.getTime() - slot.start.getTime();
        busyTimeMs += slotDurationMs;
      }

      const busyTimeHours = busyTimeMs / (1000 * 60 * 60);
      const freeTimeHours = totalTimeHours - busyTimeHours;
      const utilizationPercentage =
        totalTimeHours > 0 ? (busyTimeHours / totalTimeHours) * 100 : 0;

      return {
        totalTimeHours: Math.round(totalTimeHours * 100) / 100,
        busyTimeHours: Math.round(busyTimeHours * 100) / 100,
        freeTimeHours: Math.round(freeTimeHours * 100) / 100,
        utilizationPercentage: Math.round(utilizationPercentage * 100) / 100,
        busySlots,
      };
    } catch (error) {
      this.logger.error('Failed to get availability summary', error);
      throw new Error(
        `${KERIO_ERROR_CODES.CONNECTION_FAILED}: ${error.message}`,
      );
    }
  }

  private async performAvailabilityCheck(
    fromDate: Date,
    toDate: Date,
    userEmail: string,
    includePrivate: boolean,
    includeTentative: boolean,
  ): Promise<AvailabilitySlot[]> {
    try {
      const service = this.connectionService.getService();
      const mailbox = new ews.Mailbox(userEmail);
      const folderId = new ews.FolderId(
        ews.WellKnownFolderName.Calendar,
        mailbox,
      );

      const calendarView = new ews.CalendarView(
        new ews.DateTime(fromDate),
        new ews.DateTime(toDate),
      );

      calendarView.PropertySet = new ews.PropertySet(
        ews.BasePropertySet.FirstClassProperties,
        ews.AppointmentSchema.Subject,
        ews.AppointmentSchema.Start,
        ews.AppointmentSchema.End,
        ews.AppointmentSchema.Location,
        ews.AppointmentSchema.LegacyFreeBusyStatus,
        ews.AppointmentSchema.Sensitivity,
      );

      const findResults = await service.FindItems(folderId, calendarView);
      const availabilitySlots: AvailabilitySlot[] = [];

      for (const item of findResults.Items) {
        try {
          if (!(item instanceof ews.Appointment)) {
            continue;
          }

          const appointment = item;

          if (!appointment.Body) {
            await appointment.Load(
              new ews.PropertySet(
                ews.BasePropertySet.FirstClassProperties,
                ews.AppointmentSchema.Body,
                ews.AppointmentSchema.LegacyFreeBusyStatus,
                ews.AppointmentSchema.Start,
                ews.AppointmentSchema.End,
                ews.AppointmentSchema.Location,
                ews.AppointmentSchema.Subject,
                ews.AppointmentSchema.Sensitivity,
              ),
            );
          }

          const freeBusyStatus = appointment.LegacyFreeBusyStatus;
          const sensitivity = appointment.Sensitivity;

          if (freeBusyStatus === ews.LegacyFreeBusyStatus.Free) {
            continue;
          }

          if (!includePrivate && sensitivity === ews.Sensitivity.Private) {
            continue;
          }

          if (
            !includeTentative &&
            freeBusyStatus === ews.LegacyFreeBusyStatus.Tentative
          ) {
            continue;
          }

          const mappedAppointment =
            ExchangeMapper.mapFromEwsAppointment(appointment);

          availabilitySlots.push({
            start: mappedAppointment.start,
            end: mappedAppointment.end,
            status: mappedAppointment.showAs,
            subject: mappedAppointment.subject,
          });
        } catch (error) {
          this.logger.warn(
            `Failed to process appointment ${item.Id?.UniqueId} during availability check`,
            { error: error.message },
          );
        }
      }

      availabilitySlots.sort((a, b) => a.start.getTime() - b.start.getTime());

      this.logger.debug('Availability check completed', {
        userEmail,
        slotCount: availabilitySlots.length,
      });

      return availabilitySlots;
    } catch (error) {
      this.logger.error('Failed to perform availability check', error);
      throw error;
    }
  }
}
