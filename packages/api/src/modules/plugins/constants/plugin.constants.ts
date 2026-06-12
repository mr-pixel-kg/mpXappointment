export enum PluginIdEnum {
  MICROSOFT_CALENDAR = 'microsoft-calendar',
  DISCORD = 'discord',
  GOOGLE_CALENDAR = 'google-calendar',
}

export enum PluginEventType {
  APPOINTMENT_CREATED = 'appointment.created',
  APPOINTMENT_CONFIRMED = 'appointment.confirmed',
  APPOINTMENT_CANCELLED = 'appointment.cancelled',
  APPOINTMENT_UPDATED = 'appointment.updated',
}

export enum PluginScope {
  ORGANIZATION = 'organization',
  CALENDAR = 'calendar',
}

export enum PluginCapability {
  EVENT_HANDLER = 'EVENT_HANDLER',
  DATA_PROVIDER = 'DATA_PROVIDER',
  HEALTH_PROVIDER = 'HEALTH_PROVIDER',
}

export enum DataProviderType {
  CALENDAR_AVAILABILITY = 'CALENDAR_AVAILABILITY',
}

export enum PluginStatus {
  LOADING = 'loading',
  READY = 'ready',
  ERROR = 'error',
}
