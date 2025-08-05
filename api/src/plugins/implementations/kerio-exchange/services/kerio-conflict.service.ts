import { Logger } from '@nestjs/common';
import * as ews from 'ews-javascript-api';
import { KerioConnectionService } from './kerio-connection.service';
import { KerioMapper } from '../utils/kerio-mapper';
import { KERIO_ERROR_CODES } from '../constants/kerio.constants';

export interface ConflictInfo {
  hasConflict: boolean;
  conflictingAppointments: Array<{
    subject: string;
    start: Date;
    end: Date;
    organizer?: string;
  }>;
  conflictType: 'none' | 'partial' | 'complete';
}

export class KerioConflictService {
  private readonly logger = new Logger(KerioConflictService.name);

  constructor(private readonly connectionService: KerioConnectionService) {}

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

          const bodyText = appointment.Body?.Text || '';

          if (KerioMapper.shouldIgnoreAppointment(bodyText)) {
            continue;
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
            `Failed to process appointment ${item.Id?.UniqueId} during conflict check: ${error.message}`,
          );
          continue;
        }
      }

      const conflictType = this.determineConflictType(
        startTime,
        endTime,
        conflictingAppointments,
      );

      return {
        hasConflict: conflictingAppointments.length > 0,
        conflictingAppointments,
        conflictType,
      };
    } catch (error) {
      this.logger.error(`Failed to check for conflicts: ${error.message}`);
      throw new Error(
        `${KERIO_ERROR_CODES.CONNECTION_FAILED}: ${error.message}`,
      );
    }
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

  async getAvailabilityInfo(
    userEmail: string,
    startTime: Date,
    endTime: Date,
  ): Promise<
    Array<{
      start: Date;
      end: Date;
      status: 'free' | 'busy' | 'tentative' | 'out-of-office';
      subject?: string;
    }>
  > {
    const conflictInfo = await this.checkForConflicts(
      userEmail,
      startTime,
      endTime,
    );

    return conflictInfo.conflictingAppointments.map((appointment) => ({
      start: appointment.start,
      end: appointment.end,
      status: 'busy' as const,
      subject: appointment.subject,
    }));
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
    duration: number,
    searchWindowHours: number = 24,
  ): Promise<Date | null> {
    const endSearchTime = new Date(
      startTime.getTime() + searchWindowHours * 60 * 60 * 1000,
    );
    const slotDurationMs = duration * 60 * 1000;

    const incrementMs = 15 * 60 * 1000;
    let currentTime = new Date(startTime);

    while (currentTime < endSearchTime) {
      const slotEndTime = new Date(currentTime.getTime() + slotDurationMs);

      if (await this.isUserAvailable(userEmail, currentTime, slotEndTime)) {
        return currentTime;
      }

      currentTime = new Date(currentTime.getTime() + incrementMs);
    }

    return null;
  }
}
