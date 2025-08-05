import { Logger } from '@nestjs/common';
import * as ews from 'ews-javascript-api';
import { AppointmentSyncDto } from '../../../dto/appointment-sync.dto';
import { SyncResult } from '../../../dto/sync-result.dto';
import { KerioConnectionService } from './kerio-connection.service';
import { KerioConflictService } from './kerio-conflict.service';
import { KerioMapper } from '../utils/kerio-mapper';
import { KerioSettings } from '../types/kerio.types';
import { KERIO_ERROR_CODES } from '../constants/kerio.constants';
import * as crypto from 'crypto';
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
  ): Promise<SyncResult> {
    if (!this.connectionService.isInitialized()) {
      throw new Error('Connection service not initialized');
    }

    return this.connectionService.executeWithRetry(
      async () => this.performDeleteAppointment(appointmentId, settings),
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
    this.logger.log(
      `KerioAppointmentService.fetchAppointments called: fromDate=${fromDate.toISOString()}, toDate=${toDate.toISOString()}, userEmail=${userEmail}, organizationId=${organizationId}, includePrivate=${includePrivate}`,
    );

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

  async findAppointmentByExternalId(
    userEmail: string,
    externalId: string,
  ): Promise<ews.Appointment | null> {
    if (!this.connectionService.isInitialized()) {
      throw new Error('Connection service not initialized');
    }

    try {
      const service = this.connectionService.getService();
      const itemId = new ews.ItemId(externalId);

      const response = await service.BindToItems(
        [itemId],
        new ews.PropertySet(ews.BasePropertySet.FirstClassProperties),
      );

      if (response?.Responses?.length > 0) {
        const firstResponse = response.Responses[0];
        if (firstResponse?.Result) {
          return firstResponse.Result as unknown as ews.Appointment;
        }
      }

      return null;
    } catch (error) {
      this.logger.error(
        `Failed to find appointment by external ID ${externalId}: ${error.message}`,
      );
      return null;
    }
  }

  async findAppointmentByToken(
    userEmail: string,
    token: string,
  ): Promise<ews.Appointment | null> {
    if (!this.connectionService.isInitialized()) {
      throw new Error('Connection service not initialized');
    }

    try {
      const service = this.connectionService.getService();
      const config = this.connectionService.getConfig();

      const mailbox = new ews.Mailbox(config.targetMailbox || userEmail);
      const folderId = new ews.FolderId(
        ews.WellKnownFolderName.Calendar,
        mailbox,
      );

      const startDate = new Date();
      const endDate = new Date();
      endDate.setDate(endDate.getDate() + 30);

      const calendarView = new ews.CalendarView(
        new ews.DateTime(startDate),
        new ews.DateTime(endDate),
      );

      calendarView.PropertySet = new ews.PropertySet(
        ews.BasePropertySet.IdOnly,
        ews.AppointmentSchema.Subject,
      );

      const findResults = await service.FindItems(folderId, calendarView);
      const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

      for (const appointmentItem of findResults.Items) {
        try {
          const response = await service.BindToItems(
            [appointmentItem.Id],
            new ews.PropertySet(
              ews.AppointmentSchema.Subject,
              ews.AppointmentSchema.Body,
            ),
          );

          if (!response?.Responses?.length || !response.Responses[0]?.Result) {
            continue;
          }

          const appointment = response.Responses[0]
            .Result as unknown as ews.Appointment;
          const bodyText = appointment.Body?.Text || '';
          const extractedHash = KerioMapper.extractSyncTokenFromBody(bodyText);

          if (extractedHash === tokenHash) {
            return appointment;
          }
        } catch (error) {
          this.logger.warn(
            `Failed to check appointment ${appointmentItem.Id?.UniqueId} for token: ${error.message}`,
          );
        }
      }

      return null;
    } catch (error) {
      this.logger.error(
        `Failed to find appointment by token: ${error.message}`,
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
    const targetEmail = config.targetMailbox || config.username;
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
            break; // continue
        }
      }
    }

    const ewsAppointment = new ews.Appointment(service);
    const appointmentData = KerioMapper.mapToEwsAppointment(appointment);
    const syncToken = KerioMapper.generateSyncToken();

    const htmlBody = KerioMapper.generateAppointmentBody(
      appointment,
      syncToken,
    );
    ewsAppointment.Body = new ews.MessageBody(ews.BodyType.HTML, htmlBody);

    KerioMapper.applyToEwsAppointment(ewsAppointment, {
      ...appointmentData,
      body: htmlBody,
    });

    await ewsAppointment.Save(folderId);

    this.logger.log(`Appointment "${appointment.title}" created successfully.`);

    return SyncResult.success(
      ewsAppointment.Id?.UniqueId,
      'Appointment successfully created in Exchange',
      {
        exchangeId: ewsAppointment.Id?.UniqueId,
        changeKey: ewsAppointment.Id?.ChangeKey,
        syncToken: syncToken.token,
      },
    );
  }

  private async performUpdateAppointment(
    appointmentId: string,
    appointment: AppointmentSyncDto,
    settings: KerioSettings,
  ): Promise<SyncResult> {
    try {
      const config = this.connectionService.getConfig();
      const targetEmail = config.targetMailbox || config.username;

      const existingAppointment = appointment.externalId
        ? await this.findAppointmentByExternalId(
            targetEmail,
            appointment.externalId,
          )
        : await this.findAppointmentByToken(targetEmail, appointmentId);

      if (!existingAppointment) {
        return SyncResult.failure(
          ['Appointment not found in Exchange'],
          'Update failed - appointment not found',
        );
      }

      const shouldCheckConflicts =
        settings.conflictResolution !== ConflictResolution.IGNORE;

      if (shouldCheckConflicts) {
        const currentStart = existingAppointment.Start
          ? new Date(existingAppointment.Start.ToString())
          : null;
        const currentEnd = existingAppointment.End
          ? new Date(existingAppointment.End.ToString())
          : null;

        const timeChanged =
          !currentStart ||
          !currentEnd ||
          currentStart.getTime() !== appointment.startTime.getTime() ||
          currentEnd.getTime() !== appointment.endTime.getTime();

        if (timeChanged) {
          const conflictInfo = await this.conflictService.checkForConflicts(
            targetEmail,
            appointment.startTime,
            appointment.endTime,
            existingAppointment.Id?.UniqueId,
          );

          if (conflictInfo.hasConflict) {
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

            this.logger.warn(
              `Conflict detected during update of "${appointment.title}" (${conflictInfo.conflictingAppointments.length} conflict(s))`,
            );
          }
        }
      }

      const appointmentData = KerioMapper.mapToEwsAppointment(appointment);
      KerioMapper.applyToEwsAppointment(existingAppointment, appointmentData);

      const bodyText = existingAppointment.Body?.Text || '';
      const existingToken = KerioMapper.extractSyncTokenFromBody(bodyText);

      if (existingToken) {
        const bodyWithToken = KerioMapper.generateAppointmentBody(appointment, {
          token: appointmentId,
          hash: existingToken,
        });
        existingAppointment.Body = new ews.MessageBody(
          ews.BodyType.HTML,
          bodyWithToken,
        );
      } else {
        const newToken = KerioMapper.generateSyncToken();
        const bodyWithToken = KerioMapper.generateAppointmentBody(
          appointment,
          newToken,
        );
        existingAppointment.Body = new ews.MessageBody(
          ews.BodyType.HTML,
          bodyWithToken,
        );
      }

      await existingAppointment.Update(
        ews.ConflictResolutionMode.AutoResolve,
        ews.SendInvitationsOrCancellationsMode.SendToNone,
      );

      this.logger.log(
        `Successfully updated appointment ${appointmentId} in Exchange: ${existingAppointment.Id?.UniqueId}`,
      );

      return SyncResult.success(
        existingAppointment.Id?.UniqueId,
        'Appointment successfully updated in Exchange',
        {
          exchangeId: existingAppointment.Id?.UniqueId,
          changeKey: existingAppointment.Id?.ChangeKey,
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
  ): Promise<SyncResult> {
    try {
      const config = this.connectionService.getConfig();
      const targetEmail =
        settings.targetMailbox || config.targetMailbox || config.username;

      const appointment = await this.findAppointmentByToken(
        targetEmail,
        appointmentId,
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

      this.logger.log(
        `performFetchAppointments: fromDate=${fromDate.toISOString()}, toDate=${toDate.toISOString()}, targetEmail=${targetEmail}, includePrivate=${includePrivate}`,
      );

      const fromDay = fromDate.toLocaleDateString('en-US', {
        weekday: 'long',
        timeZone: 'UTC',
      });
      const toDay = toDate.toLocaleDateString('en-US', {
        weekday: 'long',
        timeZone: 'UTC',
      });
      this.logger.log(
        `Date range: ${fromDay} (${fromDate.toISOString()}) to ${toDay} (${toDate.toISOString()})`,
      );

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

      this.logger.debug(
        `EWS FindItems returned ${findResults.Items?.length || 0} items`,
      );

      const appointments: AppointmentSyncDto[] = [];

      for (const item of findResults.Items) {
        try {
          this.logger.debug(
            `Processing item ${item.Id?.UniqueId}, type: ${item.constructor.name}`,
          );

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
            this.logger.debug(
              `Loading additional properties for appointment ${appointment.Id?.UniqueId}`,
            );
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
          const freeBusyStatus = appointment.LegacyFreeBusyStatus;
          const sensitivity = appointment.Sensitivity;
          const subject = appointment.Subject || 'No Subject';
          const start = appointment.Start?.ToISOString() || 'No Start';
          const end = appointment.End?.ToISOString() || 'No End';

          this.logger.debug(
            `Appointment details: Subject="${subject}", Start=${start}, End=${end}, FreeBusyStatus=${freeBusyStatus}, Sensitivity=${sensitivity}`,
          );

          if (KerioMapper.shouldIgnoreAppointment(bodyText)) {
            this.logger.debug(
              `Skipping appointment ${appointment.Id?.UniqueId} - marked with ignore marker`,
            );
            continue;
          }

          if (freeBusyStatus === ews.LegacyFreeBusyStatus.Free) {
            this.logger.debug(
              `Skipping appointment ${appointment.Id?.UniqueId} - FreeBusyStatus is Free`,
            );
            continue;
          }

          if (!includePrivate && sensitivity === ews.Sensitivity.Private) {
            this.logger.debug(
              `Skipping appointment ${appointment.Id?.UniqueId} - Private appointment and includePrivate=false`,
            );
            continue;
          }

          this.logger.debug(
            `Including appointment ${appointment.Id?.UniqueId} in results`,
          );

          const mappedAppointment = KerioMapper.mapFromEwsAppointment(
            appointment,
            organizationId,
          );

          appointments.push(mappedAppointment);
        } catch (error) {
          this.logger.warn(
            `Failed to process appointment ${item.Id?.UniqueId}: ${error.message}`,
          );
          continue;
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
