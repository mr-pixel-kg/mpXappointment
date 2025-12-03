import * as ews from 'ews-javascript-api';
import {
  PluginLogger,
  PluginStorage,
} from '@/plugin-system/core/interfaces/plugin.interface';
import { ExchangeConnectionService } from './exchange-connection.service';
import { ExchangeConflictService } from './exchange-conflict.service';
import { ExchangeMapper } from '../utils/exchange-mapper.util';
import { ExchangeValidator } from '../utils/exchange-validator.util';
import { SyncOperation } from '../types/exchange.types';
import { STORAGE_KEYS, KERIO_CONSTANTS } from '../constants/kerio.constants';

export class ExchangeAppointmentService {
  constructor(
    private readonly connectionService: ExchangeConnectionService,
    private readonly conflictService: ExchangeConflictService,
    private readonly logger: PluginLogger,
    private readonly storage: PluginStorage,
  ) {}

  async createAppointment(
    appointment: {
      id: string;
      title: string;
      startTime: Date;
      endTime: Date;
      location?: string;
      confirmed?: boolean;
      organizationId?: string;
      attendees?: Array<{ email: string; name: string; type?: string }>;
      phone?: string;
      notes?: string;
      appointmentType?: string;
      firstName?: string;
      lastName?: string;
    },
    targetMailbox: string,
    conflictResolution: 'ignore' | 'error',
  ): Promise<SyncOperation> {
    if (!this.connectionService.isInitialized()) {
      throw new Error('Connection service not initialized');
    }

    return this.connectionService.executeWithRetry(
      async () =>
        this.performCreateAppointment(
          appointment,
          targetMailbox,
          conflictResolution,
        ),
      'create',
    );
  }

  async updateAppointment(
    appointmentId: string,
    appointment: {
      title: string;
      startTime: Date;
      endTime: Date;
      location?: string;
      confirmed?: boolean;
      externalId?: string;
      organizationId?: string;
      attendees?: Array<{ email: string; name: string; type?: string }>;
      phone?: string;
      notes?: string;
      appointmentType?: string;
      firstName?: string;
      lastName?: string;
    },
    targetMailbox: string,
    conflictResolution: 'ignore' | 'error',
  ): Promise<SyncOperation> {
    if (!this.connectionService.isInitialized()) {
      throw new Error('Connection service not initialized');
    }

    return this.connectionService.executeWithRetry(
      async () =>
        this.performUpdateAppointment(
          appointmentId,
          appointment,
          targetMailbox,
          conflictResolution,
        ),
      'update',
    );
  }

  async deleteAppointment(
    appointmentId: string,
    externalId: string,
    targetMailbox: string,
  ): Promise<SyncOperation> {
    if (!this.connectionService.isInitialized()) {
      throw new Error('Connection service not initialized');
    }

    return this.connectionService.executeWithRetry(
      async () =>
        this.performDeleteAppointment(appointmentId, externalId, targetMailbox),
      'delete',
    );
  }

  async findAppointmentByExternalId(
    userEmail: string,
    externalId: string,
  ): Promise<ews.Appointment | null> {
    if (!this.connectionService.isInitialized()) {
      throw new Error('Connection service not initialized');
    }

    this.logger.debug('Searching for appointment by external ID', {
      userEmail,
      externalId: externalId.substring(0, 50) + '...',
    });

    if (!ExchangeValidator.validateExternalId(externalId)) {
      this.logger.warn('Invalid external ID format', { externalId });
      return null;
    }

    try {
      const service = this.connectionService.getService();

      try {
        const itemId = new ews.ItemId(externalId);
        const propertySet = new ews.PropertySet(
          ews.BasePropertySet.FirstClassProperties,
        );
        propertySet.Add(ews.AppointmentSchema.Start);
        propertySet.Add(ews.AppointmentSchema.End);
        propertySet.Add(ews.AppointmentSchema.Subject);
        propertySet.Add(ews.AppointmentSchema.LegacyFreeBusyStatus);
        propertySet.Add(ews.ItemSchema.Id);

        const appointment = await ews.Appointment.Bind(
          service,
          itemId,
          propertySet,
        );

        if (appointment) {
          this.logger.debug('Found appointment via direct bind', {
            id: appointment.Id?.UniqueId,
            subject: appointment.Subject,
          });
          return appointment;
        }
      } catch (bindError) {
        this.logger.debug('Direct bind failed, searching calendar folder', {
          error: bindError.message,
        });
      }

      const mailbox = new ews.Mailbox(userEmail);
      const folderId = new ews.FolderId(
        ews.WellKnownFolderName.Calendar,
        mailbox,
      );

      const itemView = new ews.ItemView(100);
      itemView.PropertySet = new ews.PropertySet(
        ews.BasePropertySet.FirstClassProperties,
        ews.AppointmentSchema.Start,
        ews.AppointmentSchema.End,
        ews.AppointmentSchema.Subject,
        ews.AppointmentSchema.LegacyFreeBusyStatus,
      );

      const findResults = await service.FindItems(folderId, itemView);

      for (const item of findResults.Items || []) {
        if (
          item instanceof ews.Appointment &&
          item.Id?.UniqueId === externalId
        ) {
          this.logger.debug('Found appointment via calendar search', {
            id: item.Id.UniqueId,
            subject: item.Subject,
          });
          return item;
        }
      }

      this.logger.warn('Appointment not found', { externalId });
      return null;
    } catch (error) {
      this.logger.error(
        'Failed to find appointment by external ID',
        error instanceof Error ? error : new Error(String(error)),
        { externalId },
      );
      return null;
    }
  }

  private async performCreateAppointment(
    appointment: {
      id: string;
      title: string;
      startTime: Date;
      endTime: Date;
      location?: string;
      confirmed?: boolean;
      organizationId?: string;
      attendees?: Array<{ email: string; name: string; type?: string }>;
      phone?: string;
      notes?: string;
      appointmentType?: string;
      firstName?: string;
      lastName?: string;
    },
    targetMailbox: string,
    conflictResolution: 'ignore' | 'error',
  ): Promise<SyncOperation> {
    const service = this.connectionService.getService();
    const mailbox = new ews.Mailbox(targetMailbox);
    const folderId = new ews.FolderId(
      ews.WellKnownFolderName.Calendar,
      mailbox,
    );

    if (conflictResolution !== 'ignore') {
      const { hasConflict, conflictingAppointments } =
        await this.conflictService.checkForConflicts(
          targetMailbox,
          appointment.startTime,
          appointment.endTime,
        );

      if (hasConflict && conflictResolution === 'error') {
        const conflictMessage = `Conflict detected for "${appointment.title}" (${conflictingAppointments.length} conflict(s))`;
        this.logger.error(conflictMessage);
        return {
          success: false,
          errors: ['Appointment conflicts with existing calendar entry'],
          message: 'Conflict detected - creation aborted',
        };
      }
    }

    const ewsAppointment = new ews.Appointment(service);
    const appointmentData = ExchangeMapper.mapToEwsAppointment(appointment);

    const htmlBody = ExchangeMapper.generateAppointmentBody(appointment);
    const messageBody = new ews.MessageBody(htmlBody);
    messageBody.BodyType = ews.BodyType.HTML;
    ewsAppointment.Body = messageBody;

    ExchangeMapper.applyToEwsAppointment(ewsAppointment, {
      ...appointmentData,
      body: htmlBody,
    });

    if (appointment.confirmed === false) {
      ewsAppointment.LegacyFreeBusyStatus = ews.LegacyFreeBusyStatus.Tentative;
    } else {
      ewsAppointment.LegacyFreeBusyStatus = ews.LegacyFreeBusyStatus.Busy;
    }

    await ewsAppointment.Save(folderId, ews.SendInvitationsMode.SendToNone);

    const uniqueId = ewsAppointment.Id?.UniqueId;

    if (!uniqueId) {
      this.logger.error('No UniqueId returned from Exchange after creation');
      return {
        success: false,
        errors: ['No UniqueId returned from Exchange'],
        message: 'Appointment creation failed - missing UniqueId',
      };
    }

    await this.storage.set(
      `${STORAGE_KEYS.APPOINTMENT_MAPPING}:${appointment.id}`,
      uniqueId,
      KERIO_CONSTANTS.CACHE_TTL,
    );

    this.logger.info('Appointment created successfully', {
      title: appointment.title,
      exchangeId: uniqueId,
    });

    return {
      success: true,
      exchangeId: uniqueId,
      changeKey: ewsAppointment.Id?.ChangeKey,
      message: 'Appointment successfully created in Exchange',
    };
  }

  private async performUpdateAppointment(
    appointmentId: string,
    appointment: {
      title: string;
      startTime: Date;
      endTime: Date;
      location?: string;
      confirmed?: boolean;
      externalId?: string;
      organizationId?: string;
      attendees?: Array<{ email: string; name: string; type?: string }>;
      phone?: string;
      notes?: string;
      appointmentType?: string;
      firstName?: string;
      lastName?: string;
    },
    targetMailbox: string,
    conflictResolution: 'ignore' | 'error',
  ): Promise<SyncOperation> {
    this.logger.debug('Starting appointment update', {
      appointmentId,
      confirmed: appointment.confirmed,
      targetMailbox,
    });

    if (!appointment.externalId) {
      this.logger.warn('No external ID provided for appointment update', {
        appointmentId,
      });
      return {
        success: false,
        errors: ['No external ID available for appointment update'],
        message: 'Update failed - missing external ID',
      };
    }

    const existingAppointment = await this.findAppointmentByExternalId(
      targetMailbox,
      appointment.externalId,
    );

    if (!existingAppointment) {
      this.logger.warn('Appointment not found in Exchange', {
        appointmentId,
        externalId: appointment.externalId,
      });
      return {
        success: false,
        errors: ['Appointment not found in Exchange'],
        message: 'Update failed - appointment not found',
      };
    }

    if (conflictResolution !== 'ignore') {
      const currentStart = existingAppointment.Start
        ? new Date(existingAppointment.Start.ToString())
        : null;
      const currentEnd = existingAppointment.End
        ? new Date(existingAppointment.End.ToString())
        : null;

      const timeChanged =
        currentStart &&
        currentEnd &&
        (currentStart.getTime() !== appointment.startTime.getTime() ||
          currentEnd.getTime() !== appointment.endTime.getTime());

      if (timeChanged) {
        this.logger.debug('Time changed detected, checking for conflicts');

        const conflictInfo = await this.conflictService.checkForConflicts(
          targetMailbox,
          appointment.startTime,
          appointment.endTime,
          existingAppointment.Id?.UniqueId,
        );

        if (conflictInfo.hasConflict && conflictResolution === 'error') {
          this.logger.warn(
            `Conflict detected during update of "${appointment.title}"`,
            { conflicts: conflictInfo.conflictingAppointments.length },
          );
          return {
            success: false,
            errors: ['Updated time conflicts with existing calendar entry'],
            message: 'Conflict detected - update aborted',
          };
        }
      }
    }

    const appointmentData = ExchangeMapper.mapToEwsAppointment(appointment);
    ExchangeMapper.applyToEwsAppointment(existingAppointment, appointmentData);

    if (appointment.confirmed === false) {
      existingAppointment.LegacyFreeBusyStatus =
        ews.LegacyFreeBusyStatus.Tentative;
    } else if (appointment.confirmed === true) {
      existingAppointment.LegacyFreeBusyStatus = ews.LegacyFreeBusyStatus.Busy;
    }

    const htmlBody = ExchangeMapper.generateAppointmentBody(appointment);
    const updateMessageBody = new ews.MessageBody(htmlBody);
    updateMessageBody.BodyType = ews.BodyType.HTML;
    existingAppointment.Body = updateMessageBody;

    await existingAppointment.Update(
      ews.ConflictResolutionMode.AutoResolve,
      ews.SendInvitationsOrCancellationsMode.SendToNone,
    );

    this.logger.info('Appointment updated successfully', {
      appointmentId,
      exchangeId: existingAppointment.Id?.UniqueId,
    });

    return {
      success: true,
      exchangeId: existingAppointment.Id?.UniqueId,
      changeKey: existingAppointment.Id?.ChangeKey,
      message: 'Appointment successfully updated in Exchange',
    };
  }

  private async performDeleteAppointment(
    appointmentId: string,
    externalId: string,
    targetMailbox: string,
  ): Promise<SyncOperation> {
    if (!ExchangeValidator.validateExternalId(externalId)) {
      this.logger.warn('No valid external ID provided for deletion', {
        appointmentId,
      });
      return {
        success: false,
        errors: ['No external ID available for appointment deletion'],
        message: 'Delete failed - missing external ID',
      };
    }

    const appointment = await this.findAppointmentByExternalId(
      targetMailbox,
      externalId,
    );

    if (!appointment) {
      return {
        success: false,
        errors: ['Appointment not found in Exchange'],
        message: 'Delete failed - appointment not found',
      };
    }

    await appointment.Delete(ews.DeleteMode.HardDelete);

    await this.storage.delete(
      `${STORAGE_KEYS.APPOINTMENT_MAPPING}:${appointmentId}`,
    );

    this.logger.info('Appointment deleted successfully', {
      appointmentId,
      exchangeId: appointment.Id?.UniqueId,
    });

    return {
      success: true,
      message: 'Appointment successfully deleted from Exchange',
    };
  }
}
