import * as ews from 'ews-javascript-api';
import { PluginLogger } from '@/plugin-system/core/interfaces/plugin.interface';
import { ExchangeConnectionService } from './exchange-connection.service';
import { ConflictInfo } from '../types/exchange.types';
import { KERIO_ERROR_CODES } from '../constants/kerio.constants';

export class ExchangeConflictService {
  constructor(
    private readonly connectionService: ExchangeConnectionService,
    private readonly logger: PluginLogger,
  ) {}

  async checkForConflicts(
    userEmail: string,
    startTime: Date,
    endTime: Date,
    excludeAppointmentId?: string,
  ): Promise<ConflictInfo> {
    if (!this.connectionService.isInitialized()) {
      throw new Error('Connection service not initialized');
    }

    try {
      const service = this.connectionService.getService();
      const mailbox = new ews.Mailbox(userEmail);
      const folderId = new ews.FolderId(
        ews.WellKnownFolderName.Calendar,
        mailbox,
      );

      const calendarView = new ews.CalendarView(
        new ews.DateTime(startTime),
        new ews.DateTime(endTime),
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
      const conflictingAppointments: ConflictInfo['conflictingAppointments'] =
        [];

      for (const item of findResults.Items) {
        try {
          if (!(item instanceof ews.Appointment)) {
            continue;
          }

          const appointment = item;

          if (
            excludeAppointmentId &&
            appointment.Id?.UniqueId === excludeAppointmentId
          ) {
            continue;
          }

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

          if (
            appointment.LegacyFreeBusyStatus === ews.LegacyFreeBusyStatus.Free
          ) {
            continue;
          }

          const appointmentStart = appointment.Start
            ? new Date(appointment.Start.ToString())
            : null;
          const appointmentEnd = appointment.End
            ? new Date(appointment.End.ToString())
            : null;

          if (appointmentStart && appointmentEnd) {
            const hasOverlap = this.checkTimeOverlap(
              startTime,
              endTime,
              appointmentStart,
              appointmentEnd,
            );

            if (hasOverlap) {
              conflictingAppointments.push({
                subject: appointment.Subject || 'No Subject',
                start: appointmentStart,
                end: appointmentEnd,
                organizer:
                  appointment.Organizer?.Name || appointment.Organizer?.Address,
              });
            }
          }
        } catch (error) {
          this.logger.warn(
            `Failed to process appointment ${item.Id?.UniqueId} during conflict check`,
            { error: error.message },
          );
        }
      }

      const conflictType = this.determineConflictType(
        startTime,
        endTime,
        conflictingAppointments,
      );

      this.logger.debug('Conflict check completed', {
        userEmail,
        conflictCount: conflictingAppointments.length,
        conflictType,
      });

      return {
        hasConflict: conflictingAppointments.length > 0,
        conflictingAppointments,
        conflictType,
      };
    } catch (error) {
      this.logger.error('Failed to check for conflicts', error);
      throw new Error(
        `${KERIO_ERROR_CODES.CONNECTION_FAILED}: ${error.message}`,
      );
    }
  }

  async isUserAvailable(
    userEmail: string,
    startTime: Date,
    endTime: Date,
    excludeAppointmentId?: string,
  ): Promise<boolean> {
    const conflictInfo = await this.checkForConflicts(
      userEmail,
      startTime,
      endTime,
      excludeAppointmentId,
    );

    return !conflictInfo.hasConflict;
  }

  async findNextAvailableSlot(
    userEmail: string,
    startTime: Date,
    durationMinutes: number,
    searchWindowHours: number = 24,
  ): Promise<Date | null> {
    const endSearchTime = new Date(
      startTime.getTime() + searchWindowHours * 60 * 60 * 1000,
    );
    const slotDurationMs = durationMinutes * 60 * 1000;
    const incrementMs = 15 * 60 * 1000;
    let currentTime = new Date(startTime);

    this.logger.debug('Searching for next available slot', {
      userEmail,
      startTime,
      durationMinutes,
      searchWindowHours,
    });

    while (currentTime < endSearchTime) {
      const slotEndTime = new Date(currentTime.getTime() + slotDurationMs);

      if (await this.isUserAvailable(userEmail, currentTime, slotEndTime)) {
        this.logger.info('Found available slot', {
          userEmail,
          slotStart: currentTime,
          slotEnd: slotEndTime,
        });
        return currentTime;
      }

      currentTime = new Date(currentTime.getTime() + incrementMs);
    }

    this.logger.warn('No available slot found', {
      userEmail,
      searchWindowHours,
    });

    return null;
  }

  private checkTimeOverlap(
    start1: Date,
    end1: Date,
    start2: Date,
    end2: Date,
  ): boolean {
    return start1 < end2 && end1 > start2;
  }

  private determineConflictType(
    startTime: Date,
    endTime: Date,
    conflictingAppointments: ConflictInfo['conflictingAppointments'],
  ): ConflictInfo['conflictType'] {
    if (conflictingAppointments.length === 0) {
      return 'none';
    }

    for (const conflict of conflictingAppointments) {
      if (conflict.start <= startTime && conflict.end >= endTime) {
        return 'complete';
      }
      if (startTime <= conflict.start && endTime >= conflict.end) {
        return 'complete';
      }
    }

    return 'partial';
  }
}
