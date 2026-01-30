import {
  DataProviderType,
  PluginCapability,
  PluginEventType,
  PluginIdEnum,
  PluginScope,
} from '../../constants/plugin.constants';
import type { PluginManifest } from '../../infrastructure/interfaces/plugin.interface';
import { DYNAMIC_OPTIONS_CALENDARS } from './types/microsoft-calendar.types';

export const MICROSOFT_CALENDAR_MANIFEST: PluginManifest = {
  id: PluginIdEnum.MICROSOFT_CALENDAR,
  name: 'Microsoft Calendar',
  version: '2.0.0',
  description: 'Sync appointments with Microsoft 365 Calendar and use its availability',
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
        description: 'Connect your Microsoft account to sync calendars',
        oauthProvider: PluginIdEnum.MICROSOFT_CALENDAR,
      },
      calendarId: {
        type: 'enum',
        required: false,
        description: 'Select which Microsoft calendar to sync with',
        dynamicOptions: {
          type: DYNAMIC_OPTIONS_CALENDARS,
          dependsOn: ['oauthStatus'],
        },
        allowCustomValue: true,
      },
      syncEnabled: {
        type: 'boolean',
        required: false,
        default: true,
        description: 'Enable appointment sync to Microsoft Calendar',
      },
    },
  },
};
