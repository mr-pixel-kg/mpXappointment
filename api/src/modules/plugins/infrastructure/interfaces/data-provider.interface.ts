import type { DataProviderMetadata } from '../decorators/data-provider.decorator';

export interface ProviderContext {
  organizationId: string;
  calendarId: string;
  config: Record<string, unknown>;
}

export interface BusySlot {
  start: Date;
  end: Date;
  source: string;
  externalId?: string;
  subject?: string;
}

export interface ICalendarAvailabilityProvider {
  getBusySlots(context: ProviderContext, start: Date, end: Date): Promise<BusySlot[]>;
}

export interface RegisteredDataProvider {
  metadata: DataProviderMetadata;
  instance: ICalendarAvailabilityProvider;
}
