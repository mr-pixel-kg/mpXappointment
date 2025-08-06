import { Logger } from '@nestjs/common';
import {
  AvailabilitySlot,
  ConflictResolution,
} from '../../../interfaces/plugin.interface';
import { KerioConnectionService } from './kerio-connection.service';
import { KerioConflictService } from './kerio-conflict.service';
import { KerioAppointmentService } from './kerio-appointment.service';
import { KERIO_ERROR_CODES } from '../constants/kerio.constants';

export interface AvailabilityOptions {
  userEmail?: string;
  conflictResolution: ConflictResolution;
  includePrivate?: boolean;
  includeTentative?: boolean;
  timeSlotMinutes?: number;
}

export interface TimeSlot {
  start: Date;
  end: Date;
  available: boolean;
  reason?: string;
}

export class KerioAvailabilityService {
  private readonly logger = new Logger(KerioAvailabilityService.name);

  constructor(
    private readonly connectionService: KerioConnectionService,
    private readonly conflictService: KerioConflictService,
    private readonly appointmentService: KerioAppointmentService,
  ) {}

  async checkAvailability(
    fromDate: Date,
    toDate: Date,
    options?: AvailabilityOptions,
  ): Promise<AvailabilitySlot[]> {
    if (!this.connectionService.isInitialized()) {
      throw new Error('Connection service not initialized');
    }

    return this.connectionService.executeWithRetry(
      async () => this.performAvailabilityCheck(fromDate, toDate, options),
      'availability',
    );
  }

  async isTimeSlotAvailable(
    startTime: Date,
    endTime: Date,
    userEmail?: string,
    options?: AvailabilityOptions,
  ): Promise<boolean> {
    if (!this.connectionService.isInitialized()) {
      throw new Error('Connection service not initialized');
    }

    try {
      if (options?.conflictResolution === ConflictResolution.IGNORE) {
        this.logger.log(
          'ConflictResolution is set to IGNORE - returning true for time slot availability',
        );
        return true;
      }

      const config = this.connectionService.getConfig();
      const targetEmail = userEmail || config.targetMailbox || config.username;

      return await this.conflictService.isUserAvailable(
        targetEmail,
        startTime,
        endTime,
      );
    } catch (error) {
      this.logger.error(
        `Failed to check time slot availability: ${error.message}`,
      );
      throw new Error(
        `${KERIO_ERROR_CODES.CONNECTION_FAILED}: ${error.message}`,
      );
    }
  }

  async findAvailableSlots(
    fromDate: Date,
    toDate: Date,
    slotDurationMinutes: number,
    options?: AvailabilityOptions,
  ): Promise<TimeSlot[]> {
    if (!this.connectionService.isInitialized()) {
      throw new Error('Connection service not initialized');
    }

    try {
      const config = this.connectionService.getConfig();
      const targetEmail =
        options?.userEmail || config.targetMailbox || config.username;

      if (!targetEmail) {
        throw new Error('Target email is required for availability check');
      }

      const busySlots = await this.checkAvailability(fromDate, toDate, options);

      const timeSlots: TimeSlot[] = [];
      const slotDurationMs = slotDurationMinutes * 60 * 1000;
      const incrementMs = (options?.timeSlotMinutes || 30) * 60 * 1000;

      let currentTime = new Date(fromDate);

      while (currentTime < toDate) {
        const slotEnd = new Date(currentTime.getTime() + slotDurationMs);

        if (slotEnd > toDate) {
          break;
        }

        let isAvailable = true;
        let conflictReason = '';

        for (const busySlot of busySlots) {
          if (
            this.slotsOverlap(
              currentTime,
              slotEnd,
              busySlot.start,
              busySlot.end,
            )
          ) {
            isAvailable = false;
            conflictReason = `Conflicts with: ${busySlot.subject || 'Busy time'}`;
            break;
          }
        }

        timeSlots.push({
          start: new Date(currentTime),
          end: new Date(slotEnd),
          available: isAvailable,
          reason: conflictReason || undefined,
        });

        currentTime = new Date(currentTime.getTime() + incrementMs);
      }

      this.logger.log(
        `Found ${timeSlots.filter((slot) => slot.available).length} available slots out of ${timeSlots.length} total slots`,
      );

      return timeSlots;
    } catch (error) {
      this.logger.error(`Failed to find available slots: ${error.message}`);
      throw new Error(
        `${KERIO_ERROR_CODES.CONNECTION_FAILED}: ${error.message}`,
      );
    }
  }

  async getNextAvailableSlot(
    afterTime: Date,
    slotDurationMinutes: number,
    searchWindowHours: number = 24,
    userEmail?: string,
  ): Promise<Date | null> {
    if (!this.connectionService.isInitialized()) {
      throw new Error('Connection service not initialized');
    }

    try {
      const config = this.connectionService.getConfig();
      const targetEmail = userEmail || config.targetMailbox || config.username;

      return await this.conflictService.findNextAvailableSlot(
        targetEmail,
        afterTime,
        slotDurationMinutes,
        searchWindowHours,
      );
    } catch (error) {
      this.logger.error(`Failed to get next available slot: ${error.message}`);
      throw new Error(
        `${KERIO_ERROR_CODES.CONNECTION_FAILED}: ${error.message}`,
      );
    }
  }

  async getAvailabilitySummary(
    fromDate: Date,
    toDate: Date,
    options?: AvailabilityOptions,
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
      const busySlots = await this.checkAvailability(fromDate, toDate, options);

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
      this.logger.error(`Failed to get availability summary: ${error.message}`);
      throw new Error(
        `${KERIO_ERROR_CODES.CONNECTION_FAILED}: ${error.message}`,
      );
    }
  }

  async validateScheduling(
    appointments: Array<{
      start: Date;
      end: Date;
      title?: string;
    }>,
    userEmail?: string,
    options?: AvailabilityOptions,
  ): Promise<
    Array<{
      appointment: { start: Date; end: Date; title?: string };
      canSchedule: boolean;
      conflicts: string[];
    }>
  > {
    if (!this.connectionService.isInitialized()) {
      throw new Error('Connection service not initialized');
    }

    try {
      if (options?.conflictResolution === ConflictResolution.IGNORE) {
        this.logger.log(
          'ConflictResolution is set to IGNORE - allowing all appointments to be scheduled',
        );
        return appointments.map((appointment) => ({
          appointment,
          canSchedule: true,
          conflicts: [],
        }));
      }

      const config = this.connectionService.getConfig();
      const targetEmail = userEmail || config.targetMailbox || config.username;

      const results: Array<{
        appointment: { start: Date; end: Date; title?: string };
        canSchedule: boolean;
        conflicts: string[];
      }> = [];

      for (const appointment of appointments) {
        const conflictInfo = await this.conflictService.checkForConflicts(
          targetEmail,
          appointment.start,
          appointment.end,
        );

        const conflicts = conflictInfo.conflictingAppointments.map(
          (conflict) =>
            `${conflict.subject} (${conflict.start.toISOString()} - ${conflict.end.toISOString()})`,
        );

        results.push({
          appointment,
          canSchedule: !conflictInfo.hasConflict,
          conflicts,
        });
      }

      return results;
    } catch (error) {
      this.logger.error(`Failed to validate scheduling: ${error.message}`);
      throw new Error(
        `${KERIO_ERROR_CODES.CONNECTION_FAILED}: ${error.message}`,
      );
    }
  }

  private async performAvailabilityCheck(
    fromDate: Date,
    toDate: Date,
    options?: AvailabilityOptions,
  ): Promise<AvailabilitySlot[]> {
    try {
      if (options?.conflictResolution === ConflictResolution.IGNORE) {
        this.logger.log(
          'ConflictResolution is set to IGNORE - returning empty availability slots',
        );
        return [];
      }

      const config = this.connectionService.getConfig();
      const targetEmail =
        options?.userEmail || config.targetMailbox || config.username;

      const appointments = await this.appointmentService.fetchAppointments(
        fromDate,
        toDate,
        targetEmail,
        'availability-check',
        options?.includePrivate || false,
      );

      const availabilitySlots: AvailabilitySlot[] = [];

      for (const appointment of appointments) {
        if (!options?.includeTentative && appointment.showAs === 'tentative') {
          continue;
        }

        if (appointment.showAs === 'free' && !options?.includePrivate) {
          continue;
        }

        let status: AvailabilitySlot['status'];
        switch (appointment.showAs) {
          case 'free':
            status = 'free';
            break;
          case 'tentative':
            status = 'tentative';
            break;
          case 'out-of-office':
            status = 'out-of-office';
            break;
          default:
            status = 'busy';
        }

        availabilitySlots.push({
          start: appointment.startTime,
          end: appointment.endTime,
          status,
          subject: appointment.title,
        });
      }

      availabilitySlots.sort((a, b) => a.start.getTime() - b.start.getTime());

      this.logger.log(
        `Retrieved ${availabilitySlots.length} busy time slots for availability check`,
      );

      return availabilitySlots;
    } catch (error) {
      this.logger.error(
        `Failed to perform availability check: ${error.message}`,
      );
      throw error;
    }
  }

  private slotsOverlap(
    start1: Date,
    end1: Date,
    start2: Date,
    end2: Date,
  ): boolean {
    return start1 < end2 && end1 > start2;
  }
}
