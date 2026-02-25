import type { DataProviderMetadata } from '../decorators/data-provider.decorator';
import type { PluginContext } from './plugin-context.interface';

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

export interface ICalendarAvailabilityProvider<TConfig = Record<string, unknown>> {
  getBusySlots(context: PluginContext<TConfig>, start: Date, end: Date): Promise<BusySlot[]>;
}

export interface RegisteredDataProvider {
  metadata: DataProviderMetadata;
  instance: ICalendarAvailabilityProvider;
}
