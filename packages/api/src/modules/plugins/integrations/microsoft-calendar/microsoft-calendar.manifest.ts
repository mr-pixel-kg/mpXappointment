import {
  DataProviderType,
  PluginCapability,
  PluginEventType,
  PluginIdEnum,
  PluginScope,
} from '../../constants/plugin.constants';
import type { PluginManifest } from '../../infrastructure/interfaces/plugin.interface';
import { PluginI18nService } from '../../infrastructure/services/plugin-i18n.service';
import { DYNAMIC_OPTIONS_CALENDARS } from './types/microsoft-calendar.types';

export function createMicrosoftCalendarManifest(
  pluginI18n: PluginI18nService,
  lang?: string,
): PluginManifest {
  const i18n = pluginI18n.forPlugin(PluginIdEnum.MICROSOFT_CALENDAR);
  const t = (key: string) => i18n.t(key, { lang });

  return {
    id: PluginIdEnum.MICROSOFT_CALENDAR,
    name: t('manifest.name'),
    version: '3.0.0',
    author: 'mpXappointment',
    description: t('manifest.description'),
    longDescription: t('manifest.longDescription'),
    scopes: [PluginScope.CALENDAR],
    capabilities: [
      PluginCapability.EVENT_HANDLER,
      PluginCapability.DATA_PROVIDER,
      PluginCapability.HEALTH_PROVIDER,
    ],
    handledEvents: [
      PluginEventType.APPOINTMENT_CREATED,
      PluginEventType.APPOINTMENT_CONFIRMED,
      PluginEventType.APPOINTMENT_CANCELLED,
    ],
    providedData: [DataProviderType.CALENDAR_AVAILABILITY],
    configSchema: {
      calendar: {
        oauthStatus: {
          type: 'oauth',
          required: true,
          label: t('config.oauthStatus.label'),
          description: t('config.oauthStatus.description'),
          oauthProvider: PluginIdEnum.MICROSOFT_CALENDAR,
          group: t('config.groups.connection'),
        },
        calendarId: {
          type: 'enum',
          required: false,
          label: t('config.calendarId.label'),
          description: t('config.calendarId.description'),
          dynamicOptions: {
            type: DYNAMIC_OPTIONS_CALENDARS,
            dependsOn: ['oauthStatus'],
          },
          allowCustomValue: true,
          group: t('config.groups.connection'),
        },
        syncEnabled: {
          type: 'boolean',
          required: false,
          default: true,
          label: t('config.syncEnabled.label'),
          description: t('config.syncEnabled.description'),
          group: t('config.groups.eventSettings'),
        },
        language: {
          type: 'enum',
          required: false,
          default: 'en',
          label: t('config.language.label'),
          description: t('config.language.description'),
          options: [
            {
              value: 'en',
              label: t('config.language.options.en'),
            },
            {
              value: 'de',
              label: t('config.language.options.de'),
            },
          ],
          group: t('config.groups.eventSettings'),
        },
        subjectTemplate: {
          type: 'template',
          required: false,
          label: t('config.subjectTemplate.label'),
          description: t('config.subjectTemplate.description'),
          placeholder: t('config.subjectTemplate.placeholder'),
          group: t('config.groups.eventSettings'),
          variables: [
            {
              key: 'attendeeFirstName',
              label: t('config.variables.attendeeFirstName'),
              group: t('config.variableGroups.attendee'),
            },
            {
              key: 'attendeeName',
              label: t('config.variables.attendeeName'),
              group: t('config.variableGroups.attendee'),
            },
            {
              key: 'attendeeEmail',
              label: t('config.variables.attendeeEmail'),
              group: t('config.variableGroups.attendee'),
            },
            {
              key: 'appointmentType',
              label: t('config.variables.appointmentType'),
              group: t('config.variableGroups.appointment'),
            },
            {
              key: 'date',
              label: t('config.variables.date'),
              group: t('config.variableGroups.appointment'),
            },
            {
              key: 'time',
              label: t('config.variables.time'),
              group: t('config.variableGroups.appointment'),
            },
            {
              key: 'duration',
              label: t('config.variables.duration'),
              group: t('config.variableGroups.appointment'),
            },
            {
              key: 'formName',
              label: t('config.variables.formName'),
              group: t('config.variableGroups.context'),
            },
            {
              key: 'calendarName',
              label: t('config.variables.calendarName'),
              group: t('config.variableGroups.context'),
            },
            {
              key: 'organizationName',
              label: t('config.variables.organizationName'),
              group: t('config.variableGroups.context'),
            },
            {
              key: 'location',
              label: t('config.variables.location'),
              group: t('config.variableGroups.additional'),
            },
            {
              key: 'company',
              label: t('config.variables.company'),
              group: t('config.variableGroups.additional'),
            },
            {
              key: 'notes',
              label: t('config.variables.notes'),
              group: t('config.variableGroups.additional'),
            },
          ],
        },
        createTeamsMeeting: {
          type: 'boolean',
          required: false,
          default: false,
          label: t('config.createTeamsMeeting.label'),
          description: t('config.createTeamsMeeting.description'),
          group: t('config.groups.eventSettings'),
        },
        cancellationBehavior: {
          type: 'enum',
          required: false,
          default: 'delete',
          label: t('config.cancellationBehavior.label'),
          description: t('config.cancellationBehavior.description'),
          options: [
            {
              value: 'delete',
              label: t('config.cancellationBehavior.options.delete.label'),
              description: t('config.cancellationBehavior.options.delete.description'),
            },
            {
              value: 'cancel',
              label: t('config.cancellationBehavior.options.cancel.label'),
              description: t('config.cancellationBehavior.options.cancel.description'),
            },
          ],
          group: t('config.groups.cancellation'),
        },
        cancellationPrefix: {
          type: 'string',
          required: false,
          default: '[CANCELED]',
          label: t('config.cancellationPrefix.label'),
          description: t('config.cancellationPrefix.description'),
          placeholder: '[CANCELED]',
          group: t('config.groups.cancellation'),
          visibleWhen: { cancellationBehavior: 'cancel' },
        },
        reminderEnabled: {
          type: 'boolean',
          required: false,
          default: true,
          label: t('config.reminderEnabled.label'),
          description: t('config.reminderEnabled.description'),
          group: t('config.groups.reminders'),
        },
        reminderMinutes: {
          type: 'number',
          required: false,
          default: 15,
          label: t('config.reminderMinutes.label'),
          description: t('config.reminderMinutes.description'),
          placeholder: t('config.reminderMinutes.placeholder'),
          min: 1,
          max: 10080,
          group: t('config.groups.reminders'),
          visibleWhen: { reminderEnabled: true },
        },
      },
    },
  };
}
