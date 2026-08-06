import type { PluginContext } from './plugin-context.interface';

export interface BusySlot {
  start: Date;
  end: Date;
  source: string;
  externalId?: string;
  subject?: string;
}

export interface AvailableWindow {
  start: Date;
  end: Date;
  source: string;
  externalId?: string;
  subject?: string;
}

export interface ExternalProviderFailure {
  pluginId: string;
  error: Error;
}

export interface ExternalAvailabilityResult<T> {
  items: T[];
  failures: ExternalProviderFailure[];
}

export interface ICalendarAvailabilityProvider<TConfig = Record<string, unknown>> {
  getBusySlots(context: PluginContext<TConfig>, start: Date, end: Date): Promise<BusySlot[]>;
  getAvailableWindows?(
    context: PluginContext<TConfig>,
    start: Date,
    end: Date,
  ): Promise<AvailableWindow[]>;
}
