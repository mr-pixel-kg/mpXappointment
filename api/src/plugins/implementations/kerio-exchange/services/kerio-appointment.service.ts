import { Logger } from '@nestjs/common';
import * as ews from 'ews-javascript-api';
import { AppointmentSyncDto } from '../../../dto/appointment-sync.dto';
import { SyncResult } from '../../../dto/sync-result.dto';
import { KerioConnectionService } from './kerio-connection.service';
import { KerioConflictService } from './kerio-conflict.service';
import { KerioMapper } from '../utils/kerio-mapper';
import { KerioSettings } from '../types/kerio.types';
import { KERIO_ERROR_CODES } from '../constants/kerio.constants';
import { ConflictResolution } from '@/plugins/interfaces/plugin.interface';

export class KerioAppointmentService {
  private readonly logger = new Logger(KerioAppointmentService.name);

  constructor(
    private readonly connectionService: KerioConnectionService,
    private readonly conflictService: KerioConflictService,
  ) {}

  async createAppointment(
    appointment: AppointmentSyncDto,
    settings: KerioSettings,
  ): Promise<SyncResult> {
    if (!this.connectionService.isInitialized()) {
      throw new Error('Connection service not initialized');
    }

    return this.connectionService.executeWithRetry(
      async () => this.performCreateAppointment(appointment, settings),
      'create',
    );
  }

  async updateAppointment(
    appointmentId: string,
    appointment: AppointmentSyncDto,
    settings: KerioSettings,
  ): Promise<SyncResult> {
    if (!this.connectionService.isInitialized()) {
      throw new Error('Connection service not initialized');
    }

    return this.connectionService.executeWithRetry(
      async () =>
        this.performUpdateAppointment(appointmentId, appointment, settings),
      'update',
    );
  }

  async deleteAppointment(
    appointmentId: string,
    settings: KerioSettings,
    externalId?: string,
  ): Promise<SyncResult> {
    if (!this.connectionService.isInitialized()) {
      throw new Error('Connection service not initialized');
    }

    return this.connectionService.executeWithRetry(
      async () =>
        this.performDeleteAppointment(appointmentId, settings, externalId),
      'delete',
    );
  }

  async fetchAppointments(
    fromDate: Date,
    toDate: Date,
    userEmail: string,
    organizationId: string,
    includePrivate: boolean = false,
  ): Promise<AppointmentSyncDto[]> {
    if (!this.connectionService.isInitialized()) {
      throw new Error('Connection service not initialized');
    }

    return this.connectionService.executeWithRetry(
      async () =>
        this.performFetchAppointments(
          fromDate,
          toDate,
          userEmail,
          organizationId,
          includePrivate,
        ),
      'fetch',
    );
  }

  private validateExternalId(externalId: string): boolean {
    if (!externalId || typeof externalId !== 'string') {
      return false;
    }

    const isValid = externalId.trim().length > 0;

    this.logger.debug(
      `[Kerio Validate] External ID validation - ID: ${externalId.substring(0, 50)}..., Valid: ${isValid}`,
    );

    return isValid;
  }

  async findAppointmentByExternalId(
    userEmail: string,
    externalId: string,
  ): Promise<ews.Appointment | null> {
    if (!this.connectionService.isInitialized()) {
      throw new Error('Connection service not initialized');
    }

    this.logger.debug(
      `[Kerio Search] Attempting to find appointment with external ID: ${externalId}`,
    );

    if (!this.validateExternalId(externalId)) {
      this.logger.error(
        `[Kerio Search] Invalid external ID format: ${externalId}`,
      );
      return null;
    }

    try {
      const service = this.connectionService.getService();

      this.logger.debug(
        `[Kerio Search] Attempting direct ItemId binding for: ${externalId.substring(0, 50)}...`,
      );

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
          this.logger.debug(
            `[Kerio Search] Direct bind successful - Id: ${appointment.Id?.UniqueId}, Subject: "${appointment.Subject}"`,
          );
          return appointment;
        }
      } catch (bindError) {
        this.logger.debug(
          `[Kerio Search] Direct bind failed: ${bindError.message}`,
        );
      }

      this.logger.debug(
        `[Kerio Search] Direct binding failed, searching in calendar folder...`,
      );

      const config = this.connectionService.getConfig();
      const targetEmail = config.targetMailbox || config.username;
      const mailbox = new ews.Mailbox(targetEmail);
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

      this.logger.debug(
        `[Kerio Search] Calendar search returned ${findResults.Items?.length || 0} items`,
      );

      for (const item of findResults.Items || []) {
        if (
          item instanceof ews.Appointment &&
          item.Id?.UniqueId === externalId
        ) {
          this.logger.debug(
            `[Kerio Search] Found appointment by calendar search - Id: ${item.Id.UniqueId}, Subject: "${item.Subject}"`,
          );
          return item;
        }
      }

      this.logger.warn(
        `[Kerio Search] Appointment not found with external ID ${externalId.substring(0, 50)}... in calendar folder`,
      );
      return null;
    } catch (error) {
      this.logger.error(
        `[Kerio Search] Failed to find appointment by external ID ${externalId}: ${error.message}`,
      );
      return null;
    }
  }

  private async performCreateAppointment(
    appointment: AppointmentSyncDto,
    settings: KerioSettings,
  ): Promise<SyncResult> {
    const service = this.connectionService.getService();
    const config = this.connectionService.getConfig();
    const targetEmail =
      settings.targetMailbox || config.targetMailbox || config.username;
    const mailbox = new ews.Mailbox(targetEmail);
    const folderId = new ews.FolderId(
      ews.WellKnownFolderName.Calendar,
      mailbox,
    );
    if (settings.conflictResolution !== ConflictResolution.IGNORE) {
      const { hasConflict, conflictingAppointments } =
        await this.conflictService.checkForConflicts(
          targetEmail,
          appointment.startTime,
          appointment.endTime,
        );

      if (hasConflict) {
        const conflictMessage = `Conflict detected for "${appointment.title}" (${conflictingAppointments.length} conflict(s))`;

        switch (settings.conflictResolution) {
          case ConflictResolution.ERROR:
            this.logger.error(conflictMessage);
            return SyncResult.failure(
              ['Appointment conflicts with existing calendar entry'],
              'Conflict detected - creation aborted',
            );

          case ConflictResolution.SKIP:
            this.logger.warn(conflictMessage + ' – appointment skipped.');
            return SyncResult.failure(
              ['Appointment conflicts with existing calendar entry'],
              'Conflict detected - appointment skipped',
            );

          default:
            break;
        }
      }
    }

    const ewsAppointment = new ews.Appointment(service);
    if (appointment.confirmed === false) {
      ewsAppointment.LegacyFreeBusyStatus = ews.LegacyFreeBusyStatus.Tentative;
    } else {
      ewsAppointment.LegacyFreeBusyStatus = ews.LegacyFreeBusyStatus.Busy;
    }
    const appointmentData = KerioMapper.mapToEwsAppointment(appointment);

    const htmlBody = KerioMapper.generateAppointmentBody(appointment);
    ewsAppointment.Body = new ews.MessageBody(ews.BodyType.HTML, htmlBody);

    KerioMapper.applyToEwsAppointment(ewsAppointment, {
      ...appointmentData,
      body: htmlBody,
    });

    await ewsAppointment.Save(folderId, ews.SendInvitationsMode.SendToNone);

    this.logger.log(`Appointment "${appointment.title}" created successfully.`);
    this.logger.debug(
      `[Kerio Create] Created appointment with UniqueId: ${ewsAppointment.Id?.UniqueId}`,
    );
    this.logger.debug(
      `[Kerio Create] Created appointment with ChangeKey: ${ewsAppointment.Id?.ChangeKey}`,
    );

    const uniqueId = ewsAppointment.Id?.UniqueId;

    if (!uniqueId) {
      this.logger.error(
        `[Kerio Create] No UniqueId returned from Exchange after creation`,
      );
      return SyncResult.failure(
        ['No UniqueId returned from Exchange'],
        'Appointment creation failed - missing UniqueId',
      );
    }

    this.logger.debug(
      `[Kerio Create] Returning UniqueId as external ID: ${uniqueId}`,
    );

    return SyncResult.success(
      uniqueId,
      'Appointment successfully created in Exchange',
      {
        exchangeId: uniqueId,
        changeKey: ewsAppointment.Id?.ChangeKey,
      },
    );
  }

  private async performUpdateAppointment(
    appointmentId: string,
    appointment: AppointmentSyncDto,
    settings: KerioSettings,
  ): Promise<SyncResult> {
    this.logger.debug(
      `[Kerio Update] Starting appointment update - appointmentId: ${appointmentId}, confirmed: ${appointment.confirmed}, showAs: ${appointment.showAs}`,
    );

    try {
      const config = this.connectionService.getConfig();
      const targetEmail = config.targetMailbox || config.username;

      this.logger.debug(
        `[Kerio Update] Target email: ${targetEmail}, has externalId: ${!!appointment.externalId}`,
      );

      if (!appointment.externalId) {
        this.logger.error(
          `[Kerio Update] No external ID provided for appointment ${appointmentId}`,
        );
        return SyncResult.failure(
          ['No external ID available for appointment update'],
          'Update failed - missing external ID',
        );
      }

      const existingAppointment = await this.findAppointmentByExternalId(
        targetEmail,
        appointment.externalId,
      );

      if (!existingAppointment) {
        this.logger.error(
          `[Kerio Update] Appointment not found in Exchange - appointmentId: ${appointmentId}, targetEmail: ${targetEmail}, externalId: ${appointment.externalId}`,
        );

        return SyncResult.failure(
          ['Appointment not found in Exchange - external ID may be invalid'],
          'Update failed - appointment not found',
        );
      }

      if (typeof existingAppointment !== 'object' || !existingAppointment.Id) {
        this.logger.error(
          `[Kerio Update] Invalid appointment object returned from search - type: ${typeof existingAppointment}`,
        );
        return SyncResult.failure(
          ['Invalid appointment object returned from Exchange'],
          'Update failed - invalid appointment object',
        );
      }

      this.logger.debug(
        `[Kerio Update] Found existing appointment in Exchange: ${existingAppointment.Id?.UniqueId}, Subject: "${existingAppointment.Subject}"`,
      );

      const shouldCheckConflicts =
        settings.conflictResolution !== ConflictResolution.IGNORE;

      this.logger.debug(
        `[Kerio Update] Conflict resolution setting: ${settings.conflictResolution}, should check: ${shouldCheckConflicts}`,
      );

      if (shouldCheckConflicts) {
        const currentStart = existingAppointment.Start
          ? new Date(existingAppointment.Start.ToString())
          : null;
        const currentEnd = existingAppointment.End
          ? new Date(existingAppointment.End.ToString())
          : null;

        this.logger.debug(
          `[Kerio Update] Existing appointment times - Start: ${currentStart?.toISOString() || 'null'}, End: ${currentEnd?.toISOString() || 'null'}`,
        );
        this.logger.debug(
          `[Kerio Update] New appointment times - Start: ${appointment.startTime.toISOString()}, End: ${appointment.endTime.toISOString()}`,
        );

        const hasValidCurrentTimes = currentStart && currentEnd;
        const timeChanged =
          hasValidCurrentTimes &&
          (currentStart.getTime() !== appointment.startTime.getTime() ||
            currentEnd.getTime() !== appointment.endTime.getTime());

        if (timeChanged) {
          this.logger.debug(
            `[Kerio Update] Time changed detected, checking for conflicts...`,
          );

          const conflictInfo = await this.conflictService.checkForConflicts(
            targetEmail,
            appointment.startTime,
            appointment.endTime,
            existingAppointment.Id?.UniqueId,
          );

          if (conflictInfo.hasConflict) {
            this.logger.warn(
              `[Kerio Update] Conflict detected during time update of "${appointment.title}" (${conflictInfo.conflictingAppointments.length} conflict(s))`,
            );

            if (settings.conflictResolution === ConflictResolution.ERROR) {
              return SyncResult.failure(
                ['Updated time conflicts with existing calendar entry'],
                'Conflict detected - update aborted',
              );
            }

            if (settings.conflictResolution === ConflictResolution.SKIP) {
              return SyncResult.success(
                appointmentId,
                'Conflict detected - update skipped',
                { skipped: true },
              );
            }
          }
        } else if (!hasValidCurrentTimes) {
          this.logger.debug(
            `[Kerio Update] Cannot determine current times - proceeding with status-only update`,
          );
        } else {
          this.logger.debug(
            `[Kerio Update] No time change detected - proceeding with update`,
          );
        }
      }

      const appointmentData = KerioMapper.mapToEwsAppointment(appointment);
      KerioMapper.applyToEwsAppointment(existingAppointment, appointmentData);

      const currentStatus = existingAppointment.LegacyFreeBusyStatus;

      let statusChanged = false;
      if (appointment.confirmed === false) {
        const newStatus = ews.LegacyFreeBusyStatus.Tentative;
        if (currentStatus !== newStatus) {
          existingAppointment.LegacyFreeBusyStatus = newStatus;
          statusChanged = true;
          this.logger.debug(
            `[Kerio Update] Changed status from ${currentStatus} to Tentative (${newStatus})`,
          );
        } else {
          this.logger.debug(
            `[Kerio Update] Status already Tentative, no change needed`,
          );
        }
      } else if (appointment.confirmed === true) {
        const newStatus = ews.LegacyFreeBusyStatus.Busy;
        if (currentStatus !== newStatus) {
          existingAppointment.LegacyFreeBusyStatus = newStatus;
          statusChanged = true;
          this.logger.debug(
            `[Kerio Update] Changed status from ${currentStatus} to Busy (${newStatus})`,
          );
        } else {
          this.logger.debug(
            `[Kerio Update] Status already Busy, no change needed`,
          );
        }
      } else {
        this.logger.debug(
          `[Kerio Update] Confirmed is undefined, keeping current status: ${currentStatus}`,
        );
      }

      const htmlBody = KerioMapper.generateAppointmentBody(appointment);
      existingAppointment.Body = new ews.MessageBody(
        ews.BodyType.HTML,
        htmlBody,
      );

      this.logger.debug(
        `[Kerio Update] Calling Exchange Update with ConflictResolutionMode.AutoResolve`,
      );

      await existingAppointment.Update(
        ews.ConflictResolutionMode.AutoResolve,
        ews.SendInvitationsOrCancellationsMode.SendToNone,
      );

      const updateType = statusChanged ? 'status and content' : 'content';
      this.logger.log(
        `Successfully updated appointment ${appointmentId} (${updateType}) in Exchange: ${existingAppointment.Id?.UniqueId}`,
      );

      return SyncResult.success(
        existingAppointment.Id?.UniqueId,
        `Appointment ${updateType} successfully updated in Exchange`,
        {
          exchangeId: existingAppointment.Id?.UniqueId,
          changeKey: existingAppointment.Id?.ChangeKey,
          statusChanged,
        },
      );
    } catch (error) {
      this.logger.error(`Failed to update appointment: ${error.message}`);
      return SyncResult.failure(
        [error.message],
        'Failed to update appointment in Exchange',
      );
    }
  }

  private async performDeleteAppointment(
    appointmentId: string,
    settings: KerioSettings,
    externalId?: string,
  ): Promise<SyncResult> {
    try {
      const config = this.connectionService.getConfig();
      const targetEmail =
        settings.targetMailbox || config.targetMailbox || config.username;

      if (!externalId) {
        this.logger.error(
          `[Kerio Delete] No external ID provided for appointment ${appointmentId}`,
        );
        return SyncResult.failure(
          ['No external ID available for appointment deletion'],
          'Delete failed - missing external ID',
        );
      }

      const appointment = await this.findAppointmentByExternalId(
        targetEmail,
        externalId,
      );

      if (!appointment) {
        return SyncResult.failure(
          ['Appointment not found in Exchange'],
          'Delete failed - appointment not found',
        );
      }

      await appointment.Delete(ews.DeleteMode.HardDelete);

      this.logger.log(
        `Successfully deleted appointment ${appointmentId} from Exchange: ${appointment.Id?.UniqueId}`,
      );

      return SyncResult.success(
        undefined,
        'Appointment successfully deleted from Exchange',
        {
          deletedExchangeId: appointment.Id?.UniqueId,
          subject: appointment.Subject,
        },
      );
    } catch (error) {
      this.logger.error(`Failed to delete appointment: ${error.message}`);
      return SyncResult.failure(
        [error.message],
        'Failed to delete appointment from Exchange',
      );
    }
  }

  private async performFetchAppointments(
    fromDate: Date,
    toDate: Date,
    userEmail: string,
    organizationId: string,
    includePrivate: boolean,
  ): Promise<AppointmentSyncDto[]> {
    try {
      const service = this.connectionService.getService();
      const config = this.connectionService.getConfig();

      const targetEmail = config.targetMailbox || userEmail;

      const mailbox = new ews.Mailbox(targetEmail);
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

      const appointments: AppointmentSyncDto[] = [];

      for (const item of findResults.Items) {
        try {
          if (!(item instanceof ews.Appointment)) {
            this.logger.warn(
              `Item ${item.Id?.UniqueId} is not an Appointment, skipping`,
            );
            continue;
          }

          const appointment = item;

          if (
            !appointment.Body ||
            !appointment.Start ||
            !appointment.End ||
            appointment.LegacyFreeBusyStatus === undefined
          ) {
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

          const mappedAppointment = KerioMapper.mapFromEwsAppointment(
            appointment,
            organizationId,
          );

          appointments.push(mappedAppointment);
        } catch (error) {
          this.logger.warn(
            `Failed to process appointment ${item.Id?.UniqueId}: ${error.message}`,
          );
        }
      }
      this.logger.log(
        `Fetched ${appointments.length} appointments from Exchange for ${targetEmail}`,
      );

      return appointments;
    } catch (error) {
      this.logger.error(`Failed to fetch appointments: ${error.message}`);
      throw new Error(
        `${KERIO_ERROR_CODES.CONNECTION_FAILED}: ${error.message}`,
      );
    }
  }
}
