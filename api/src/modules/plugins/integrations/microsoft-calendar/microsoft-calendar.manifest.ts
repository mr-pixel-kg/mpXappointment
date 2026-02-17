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
          group: t('config.groups.syncSettings'),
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
          group: t('config.groups.syncSettings'),
        },
        subjectTemplate: {
          type: 'template',
          required: false,
          label: t('config.subjectTemplate.label'),
          description: t('config.subjectTemplate.description'),
          placeholder: t('config.subjectTemplate.placeholder'),
          group: t('config.groups.syncSettings'),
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
          group: t('config.groups.meetingOptions'),
        },
        reminderEnabled: {
          type: 'boolean',
          required: false,
          default: true,
          label: t('config.reminderEnabled.label'),
          description: t('config.reminderEnabled.description'),
          group: t('config.groups.meetingOptions'),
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
          group: t('config.groups.meetingOptions'),
        },
      },
    },
  };
}

export const MICROSOFT_CALENDAR_MANIFEST: PluginManifest = {
  id: PluginIdEnum.MICROSOFT_CALENDAR,
  name: 'Microsoft Calendar',
  version: '3.0.0',
  author: 'mpXappointment',
  description: 'Sync appointments with Microsoft 365 Calendar and use its availability',
  longDescription:
    'Seamlessly integrates with Microsoft 365 to automatically sync appointments to your Outlook calendar. ' +
    'Supports two-way availability checks, configurable event templates, Teams meeting creation, and customizable cancellation behavior. ' +
    'Connect your Microsoft account via OAuth and select which calendar to sync with.',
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
        label: 'Microsoft Account',
        description: 'Connect your Microsoft account to sync calendars',
        oauthProvider: PluginIdEnum.MICROSOFT_CALENDAR,
        group: 'Connection',
      },
      calendarId: {
        type: 'enum',
        required: false,
        label: 'Calendar',
        description: 'Select which Microsoft calendar to sync with',
        dynamicOptions: {
          type: DYNAMIC_OPTIONS_CALENDARS,
          dependsOn: ['oauthStatus'],
        },
        allowCustomValue: true,
        group: 'Connection',
      },
      syncEnabled: {
        type: 'boolean',
        required: false,
        default: true,
        label: 'Sync Enabled',
        description: 'Enable appointment sync to Microsoft Calendar',
        group: 'Sync Settings',
      },
      cancellationBehavior: {
        type: 'enum',
        required: false,
        default: 'delete',
        label: 'Cancellation Behavior',
        description: 'How to handle cancelled appointments in Microsoft Calendar',
        options: [
          {
            value: 'delete',
            label: 'Delete event',
            description: 'Permanently remove the event',
          },
          {
            value: 'cancel',
            label: 'Cancel event (recommended)',
            description: 'Mark as cancelled and notify attendees',
          },
        ],
        group: 'Sync Settings',
      },
      subjectTemplate: {
        type: 'template',
        required: false,
        label: 'Event Title Template',
        description: 'Build the calendar event title using variables below.',
        placeholder: 'e.g. {appointmentType} - {attendeeName}',
        group: 'Sync Settings',
        variables: [
          { key: 'attendeeFirstName', label: 'First Name', group: 'Attendee' },
          { key: 'attendeeName', label: 'Full Name', group: 'Attendee' },
          { key: 'attendeeEmail', label: 'Email', group: 'Attendee' },
          { key: 'appointmentType', label: 'Appointment Type', group: 'Appointment' },
          { key: 'date', label: 'Date', group: 'Appointment' },
          { key: 'time', label: 'Time', group: 'Appointment' },
          { key: 'duration', label: 'Duration', group: 'Appointment' },
          { key: 'formName', label: 'Form Name', group: 'Context' },
          { key: 'calendarName', label: 'Calendar Name', group: 'Context' },
          { key: 'organizationName', label: 'Organization', group: 'Context' },
          { key: 'location', label: 'Location', group: 'Additional' },
          { key: 'company', label: 'Company', group: 'Additional' },
          { key: 'notes', label: 'Notes', group: 'Additional' },
        ],
      },
      createTeamsMeeting: {
        type: 'boolean',
        required: false,
        default: false,
        label: 'Create Teams Meeting',
        description: 'Automatically create a Microsoft Teams meeting for each appointment',
        group: 'Meeting Options',
      },
      reminderEnabled: {
        type: 'boolean',
        required: false,
        default: true,
        label: 'Reminder',
        description: 'Enable reminders on calendar events',
        group: 'Meeting Options',
      },
      reminderMinutes: {
        type: 'number',
        required: false,
        default: 15,
        label: 'Reminder Time (Minutes)',
        description: 'Minutes before appointment to trigger reminder',
        placeholder: '15',
        min: 1,
        max: 10080,
        group: 'Meeting Options',
      },
    },
  },
};
