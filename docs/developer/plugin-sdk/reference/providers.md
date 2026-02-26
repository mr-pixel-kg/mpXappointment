---
title: Providers
description: Availability and health provider interfaces
---

# Providers

## ICalendarAvailabilityProvider

Implement this to supply external busy slots to the booking engine.

| Method         | Parameters                                                    | Returns               | Description                        |
| -------------- | ------------------------------------------------------------- | --------------------- | ---------------------------------- |
| `getBusySlots` | `context: PluginContext<TConfig>`, `start: Date`, `end: Date` | `Promise<BusySlot[]>` | Return busy slots for a time range |

::: details TypeScript Interface

```typescript
interface ICalendarAvailabilityProvider<TConfig = Record<string, unknown>> {
  getBusySlots(context: PluginContext<TConfig>, start: Date, end: Date): Promise<BusySlot[]>;
}
```

:::

## BusySlot

| Field         | Type     | Description                                            |
| ------------- | -------- | ------------------------------------------------------ |
| `start`       | `Date`   | Start time of the busy period                          |
| `end`         | `Date`   | End time of the busy period                            |
| `source`      | `string` | Identifier for the external source (e.g., `'outlook'`) |
| `externalId?` | `string` | Optional external calendar event ID                    |
| `subject?`    | `string` | Optional event subject/title                           |

::: details TypeScript Interface

```typescript
interface BusySlot {
  start: Date;
  end: Date;
  source: string;
  externalId?: string;
  subject?: string;
}
```

:::

## IPluginHealthProvider

Implement this to expose a health check for your plugin.

| Method        | Parameters | Returns                       | Description                      |
| ------------- | ---------- | ----------------------------- | -------------------------------- |
| `checkHealth` | —          | `Promise<PluginHealthStatus>` | Check external dependency health |

::: details TypeScript Interface

```typescript
interface IPluginHealthProvider {
  checkHealth(): Promise<PluginHealthStatus>;
}
```

:::

## PluginHealthStatus

| Field      | Type                      | Description                                              |
| ---------- | ------------------------- | -------------------------------------------------------- |
| `healthy`  | `boolean`                 | Whether the plugin's external dependencies are reachable |
| `message?` | `string`                  | Human-readable status message                            |
| `details?` | `Record<string, unknown>` | Additional diagnostic data                               |

::: details TypeScript Interface

```typescript
interface PluginHealthStatus {
  healthy: boolean;
  message?: string;
  details?: Record<string, unknown>;
}
```

:::
