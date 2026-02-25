---
title: Availability Providers
description: Supply external busy slots to the booking engine to prevent double-bookings
---

# Availability Providers

Availability providers supply external busy slots to the booking engine, preventing double-bookings across systems.

## Decorator

```typescript
@PluginDataProvider({
  pluginId: PluginIdEnum.MY_PLUGIN,
  dataType: DataProviderType.CALENDAR_AVAILABILITY,
})
```

| Property   | Type               | Description                           |
|------------|--------------------|---------------------------------------|
| `pluginId` | `PluginIdEnum`     | Which plugin this provider belongs to |
| `dataType` | `DataProviderType` | Must be `CALENDAR_AVAILABILITY`       |

## Interface

```typescript
export interface ICalendarAvailabilityProvider<TConfig = Record<string, unknown>> {
  getBusySlots(
    context: PluginContext<TConfig>,
    start: Date,
    end: Date,
  ): Promise<BusySlot[]>;
}
```

Your provider receives a `PluginContext` with the calendar scope and a date range, and returns an array of `BusySlot` objects.

## BusySlot

| Field        | Type     | Required | Description                           |
|--------------|----------|----------|---------------------------------------|
| `start`      | `Date`   | yes      | Slot start time                       |
| `end`        | `Date`   | yes      | Slot end time                         |
| `source`     | `string` | yes      | Identifier (typically your plugin ID) |
| `externalId` | `string` | no       | External event ID for reference       |
| `subject`    | `string` | no       | Event title/subject                   |

## Example

```typescript
@Injectable()
@PluginDataProvider({
  pluginId: PluginIdEnum.MY_PLUGIN,
  dataType: DataProviderType.CALENDAR_AVAILABILITY,
})
export class MyAvailabilityProvider
  implements ICalendarAvailabilityProvider<MyPluginConfig>
{
  constructor(private readonly externalService: MyExternalService) {}

  async getBusySlots(
    context: PluginContext<MyPluginConfig>,
    start: Date,
    end: Date,
  ): Promise<BusySlot[]> {
    const { calendarId, config, logger } = context;

    if (!calendarId) return [];
    if (!config.syncEnabled) return [];

    const events = await this.externalService.getEvents(calendarId, start, end);

    return events.map((event) => ({
      start: event.startTime,
      end: event.endTime,
      source: PluginIdEnum.MY_PLUGIN,
      externalId: event.id,
      subject: event.title,
    }));
  }
}
```

## How Providers Are Invoked

The `PluginInvokerService` calls your provider when the booking engine needs availability:

1. Finds all providers registered for `CALENDAR_AVAILABILITY`
2. For each provider, checks that the plugin is in `READY` state
3. Resolves effective config via `PluginConfigService`
4. Creates a `PluginContext` with the org/calendar scope
5. Calls `getBusySlots(context, start, end)`
6. Aggregates results from all providers

::: tip Error handling
If your provider throws, the error is logged and that provider is skipped. Other providers still run. Return an empty array `[]` for expected no-data scenarios instead of throwing.
:::
