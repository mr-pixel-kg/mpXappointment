---
title: Event Handlers
description: React to appointment lifecycle events with type-safe event handlers
---

# Event Handlers

Event handlers let your plugin react to appointment lifecycle events.

## Overview

1. Decorate a class with `@PluginEventHandler`
2. Implement the `IPluginEventHandler` interface
3. The system auto-discovers and invokes your handler when matching events fire

## The Decorator

```typescript
@PluginEventHandler({
  pluginId: PluginIdEnum.MY_PLUGIN,
  events: [
    PluginEventType.APPOINTMENT_CREATED,
    PluginEventType.APPOINTMENT_CONFIRMED,
  ],
})
```

| Property   | Type                | Description                          |
|------------|---------------------|--------------------------------------|
| `pluginId` | `PluginIdEnum`      | Which plugin this handler belongs to |
| `events`   | `PluginEventType[]` | Which events trigger this handler    |

## The Interface

```typescript
export interface IPluginEventHandler<T = unknown, TConfig = Record<string, unknown>> {
  handle(
    event: PluginEventPayload<T>,
    context: PluginContext<TConfig>,
  ): Promise<EventHandlerResult>;
}
```

Type parameters:
- `T`: the event data type (usually `AppointmentEventData`)
- `TConfig`: your plugin's config interface

## Event Types

| Event                   | Fires when                  |
|-------------------------|-----------------------------|
| `APPOINTMENT_CREATED`   | A new appointment is booked |
| `APPOINTMENT_CONFIRMED` | An appointment is confirmed |
| `APPOINTMENT_CANCELLED` | An appointment is cancelled |
| `APPOINTMENT_UPDATED`   | An appointment is modified  |

## PluginEventPayload

The `event` parameter contains:

| Field            | Type              | Description                   |
|------------------|-------------------|-------------------------------|
| `eventType`      | `PluginEventType` | Which event fired             |
| `timestamp`      | `Date`            | When the event occurred       |
| `organizationId` | `string`          | Organization UUID             |
| `calendarId`     | `string?`         | Calendar UUID (if applicable) |
| `data`           | `T`               | The event data                |
| `actor`          | `EventActor`      | Who triggered the event       |

### EventActor

```typescript
interface EventActor {
  type: 'user' | 'token' | 'system';
  userId?: string;
}
```

## AppointmentEventData

For appointment events, `event.data` has this shape:

| Field            | Type                         | Description                                |
|------------------|------------------------------|--------------------------------------------|
| `appointment`    | `Appointment`                | The appointment entity                     |
| `calendar`       | `Calendar`                   | The calendar entity                        |
| `reason`         | `string?`                    | Cancellation reason (for cancelled events) |
| `formSubmission` | `AppointmentFormSubmission?` | Form data if submitted                     |
| `calendarForm`   | `AppointmentCalendarForm?`   | Form metadata                              |
| `organization`   | `AppointmentOrganization?`   | Organization info (id, name)               |
| `urls`           | `AppointmentUrls?`           | Confirmation/cancellation/dashboard URLs   |

### Appointment

The `appointment` field is the full appointment entity:

| Field                | Type                   | Description                                 |
|----------------------|------------------------|---------------------------------------------|
| `id`                 | `string` (UUID)        | Appointment ID                              |
| `start`              | `Date`                 | Start time                                  |
| `end`                | `Date`                 | End time                                    |
| `status`             | `AppointmentStatus`    | `'pending'`, `'confirmed'`, or `'cancelled'` |
| `attendeeInfo`       | `AttendeeInfo \| null` | `{ firstName?, lastName?, email?, phone? }` |
| `cancellationReason` | `string \| null`       | Reason for cancellation                     |
| `cancelledAt`        | `Date \| null`         | When the appointment was cancelled          |
| `confirmedAt`        | `Date \| null`         | When the appointment was confirmed          |
| `createdAt`          | `Date`                 | Creation timestamp                          |
| `updatedAt`          | `Date`                 | Last update timestamp                       |

### Calendar

The `calendar` field is the calendar entity:

| Field         | Type                   | Description                       |
|---------------|------------------------|-----------------------------------|
| `id`          | `string` (UUID)        | Calendar ID                       |
| `name`        | `string`               | Display name                      |
| `slug`        | `string`               | URL-safe identifier               |
| `description` | `string \| null`       | Calendar description              |
| `color`       | `string \| null`       | Hex color (e.g., `#FF5733`)       |
| `timezone`    | `string`               | IANA timezone (default `'UTC'`)   |
| `isActive`    | `boolean`              | Whether the calendar is active    |
| `visibility`  | `CalendarVisibility`   | `'private'`, `'public'`, etc.     |
| `createdAt`   | `Date`                 | Creation timestamp                |

### AppointmentFormSubmission

When a form was submitted with the booking:

| Field             | Type                        | Description                    |
|-------------------|-----------------------------|--------------------------------|
| `id`              | `string` (UUID)             | Submission ID                  |
| `data`            | `Record<string, unknown>`   | Raw form field values          |
| `extractedFields` | `ExtractedFields \| null`   | Parsed standard fields (below) |
| `metadata`        | `SubmissionMetadata \| null` | Request metadata (below)       |

**ExtractedFields**: standard fields parsed from the form submission:

```typescript
interface ExtractedFields {
  startTime?: string;
  endTime?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  appointmentType?: string;
  notes?: string;
  location?: string;
  company?: string;
  title?: string;
  [key: string]: unknown;  // extensible
}
```

**SubmissionMetadata**: request context from the booking:

```typescript
interface SubmissionMetadata {
  ip?: string;
  userAgent?: string;
  deviceType?: string;
  referrer?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  locale?: string;
  timezone?: string;
  [key: string]: unknown;  // extensible
}
```

## EventHandlerResult

Your handler must return:

```typescript
interface EventHandlerResult {
  success: boolean;
  externalId?: string;
  error?: string;
}
```

| Field        | Description                                                               |
|--------------|---------------------------------------------------------------------------|
| `success`    | `true` if the handler completed without error                             |
| `externalId` | Optional external ID (auto-persisted to `PluginData` for the appointment) |
| `error`      | Error message if `success` is `false`                                     |

When you return an `externalId`, the system automatically stores it via `PluginDataService` and logs it in the audit trail.

## Example: Webhook Notification

```typescript
@Injectable()
@PluginEventHandler({
  pluginId: PluginIdEnum.MY_PLUGIN,
  events: [
    PluginEventType.APPOINTMENT_CREATED,
    PluginEventType.APPOINTMENT_CONFIRMED,
    PluginEventType.APPOINTMENT_CANCELLED,
    PluginEventType.APPOINTMENT_UPDATED,
  ],
})
export class MyPluginAppointmentHandler
  implements IPluginEventHandler<AppointmentEventData, MyPluginConfig>
{
  async handle(
    event: PluginEventPayload<AppointmentEventData>,
    ctx: PluginContext<MyPluginConfig>,
  ): Promise<EventHandlerResult> {
    const { config, logger } = ctx;

    if (!config.webhookUrl) {
      logger.debug('No webhook URL configured, skipping');
      return { success: true };
    }

    if (!this.isEventEnabled(event.eventType, config)) {
      return { success: true };
    }

    try {
      const payload = this.buildPayload(event);
      await fetch(config.webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      return { success: true };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      return { success: false, error: errorMessage };
    }
  }

  private isEventEnabled(eventType: PluginEventType, config: MyPluginConfig): boolean {
    switch (eventType) {
      case PluginEventType.APPOINTMENT_CREATED:
        return config.notifyOnCreated !== false;
      case PluginEventType.APPOINTMENT_CONFIRMED:
        return config.notifyOnConfirmed !== false;
      // ...
      default:
        return true;
    }
  }

  private buildPayload(event: PluginEventPayload<AppointmentEventData>) {
    return {
      eventType: event.eventType,
      appointmentId: event.data.appointment.id,
      calendarName: event.data.calendar.name,
      timestamp: event.timestamp,
    };
  }
}
```

::: tip Key patterns
- **Config-driven routing**: check config fields to decide whether to act
- **Graceful no-ops**: return `{ success: true }` when skipping (not an error)
- **Error handling**: catch exceptions, return `{ success: false, error }` instead of throwing
:::

## Error Handling

If your handler throws an unhandled exception, the `PluginInvokerService`:

1. Catches the error
2. Logs it with the plugin ID and event type
3. Records a `PLUGIN.FAILED` audit entry
4. Continues processing other handlers (one handler's failure doesn't block others)

::: tip Best practice
For expected failures (API errors, missing config), prefer returning `{ success: false, error }` over throwing. This produces a cleaner `PLUGIN.EXECUTED` audit entry with the error attached.
:::

## Runtime Checks

Before invoking your handler, the dispatcher verifies:

1. **Lifecycle**: the plugin must be in `ready` state
2. **Config**: `PluginConfigService.getEffectiveConfig()` must return a non-null result (meaning the plugin is enabled and provisioned for that org/calendar)

::: info
If either check fails, your handler is silently skipped.
:::
