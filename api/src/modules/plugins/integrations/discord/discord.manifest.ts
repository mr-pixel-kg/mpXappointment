import {
  PluginCapability,
  PluginEventType,
  PluginIdEnum,
  PluginScope,
} from '../../constants/plugin.constants';
import type { PluginManifest } from '../../infrastructure/interfaces/plugin.interface';
import { PluginI18nService } from '../../infrastructure/services/plugin-i18n.service';

export function createDiscordManifest(
  pluginI18n: PluginI18nService,
  lang?: string,
): PluginManifest {
  const i18n = pluginI18n.forPlugin(PluginIdEnum.DISCORD);
  const t = (key: string) => i18n.t(key, { lang });

  return {
    id: PluginIdEnum.DISCORD,
    name: t('manifest.name'),
    version: '1.0.0',
    author: 'mpXappointment',
    description: t('manifest.description'),
    longDescription: t('manifest.longDescription'),
    scopes: [PluginScope.ORGANIZATION, PluginScope.CALENDAR],
    capabilities: [PluginCapability.EVENT_HANDLER, PluginCapability.HEALTH_PROVIDER],
    handledEvents: [
      PluginEventType.APPOINTMENT_CREATED,
      PluginEventType.APPOINTMENT_CONFIRMED,
      PluginEventType.APPOINTMENT_CANCELLED,
      PluginEventType.APPOINTMENT_UPDATED,
    ],
    providedData: [],
    configSchema: {
      organization: {
        webhookUrl: {
          type: 'url',
          required: true,
          secret: true,
          label: t('config.webhookUrl.label'),
          description: t('config.webhookUrl.description'),
          placeholder: 'https://discord.com/api/webhooks/...',
          group: t('config.groups.connection'),
        },
        notifyOnCreated: {
          type: 'boolean',
          required: false,
          default: true,
          label: t('config.notifyOnCreated.label'),
          description: t('config.notifyOnCreated.description'),
          group: t('config.groups.notifications'),
        },
        notifyOnConfirmed: {
          type: 'boolean',
          required: false,
          default: true,
          label: t('config.notifyOnConfirmed.label'),
          description: t('config.notifyOnConfirmed.description'),
          group: t('config.groups.notifications'),
        },
        notifyOnCancelled: {
          type: 'boolean',
          required: false,
          default: true,
          label: t('config.notifyOnCancelled.label'),
          description: t('config.notifyOnCancelled.description'),
          group: t('config.groups.notifications'),
        },
        notifyOnUpdated: {
          type: 'boolean',
          required: false,
          default: true,
          label: t('config.notifyOnUpdated.label'),
          description: t('config.notifyOnUpdated.description'),
          group: t('config.groups.notifications'),
        },
        mentionRole: {
          type: 'string',
          required: false,
          label: t('config.mentionRole.label'),
          description: t('config.mentionRole.description'),
          placeholder: '123456789012345678',
          group: t('config.groups.advanced'),
        },
      },
      calendar: {
        calendarWebhookUrl: {
          type: 'url',
          required: false,
          secret: true,
          label: t('config.calendarWebhookUrl.label'),
          description: t('config.calendarWebhookUrl.description'),
          placeholder: 'https://discord.com/api/webhooks/...',
          inheritsFrom: 'webhookUrl',
          group: t('config.groups.connection'),
        },
        notifyOnCreated: {
          type: 'boolean',
          required: false,
          label: t('config.notifyOnCreated.label'),
          description: t('config.calendarNotifyOnCreated.description'),
          group: t('config.groups.notifications'),
        },
        notifyOnConfirmed: {
          type: 'boolean',
          required: false,
          label: t('config.notifyOnConfirmed.label'),
          description: t('config.calendarNotifyOnConfirmed.description'),
          group: t('config.groups.notifications'),
        },
        notifyOnCancelled: {
          type: 'boolean',
          required: false,
          label: t('config.notifyOnCancelled.label'),
          description: t('config.calendarNotifyOnCancelled.description'),
          group: t('config.groups.notifications'),
        },
        notifyOnUpdated: {
          type: 'boolean',
          required: false,
          label: t('config.notifyOnUpdated.label'),
          description: t('config.calendarNotifyOnUpdated.description'),
          group: t('config.groups.notifications'),
        },
        mentionRole: {
          type: 'string',
          required: false,
          label: t('config.mentionRole.label'),
          description: t('config.calendarMentionRole.description'),
          placeholder: '123456789012345678',
          group: t('config.groups.advanced'),
        },
        messageTemplate: {
          type: 'template',
          required: false,
          label: t('config.messageTemplate.label'),
          description: t('config.messageTemplate.description'),
          placeholder: t('config.messageTemplate.placeholder'),
          group: t('config.groups.appearance'),
          variables: [
            {
              key: 'appointeeName',
              label: t('config.variables.appointeeName'),
              group: t('config.variableGroups.appointee'),
            },
            {
              key: 'appointeeEmail',
              label: t('config.variables.appointeeEmail'),
              group: t('config.variableGroups.appointee'),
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
              key: 'serviceName',
              label: t('config.variables.serviceName'),
              group: t('config.variableGroups.appointment'),
            },
            {
              key: 'reason',
              label: t('config.variables.reason'),
              group: t('config.variableGroups.appointment'),
            },
          ],
        },
        usernameOverride: {
          type: 'string',
          required: false,
          label: t('config.usernameOverride.label'),
          description: t('config.usernameOverride.description'),
          placeholder: 'mpXappointment',
          group: t('config.groups.appearance'),
        },
        avatarUrlOverride: {
          type: 'url',
          required: false,
          label: t('config.avatarUrlOverride.label'),
          description: t('config.avatarUrlOverride.description'),
          group: t('config.groups.appearance'),
        },
      },
    },
  };
}
