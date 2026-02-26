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
| ---------- | ------------------- | ------------------------------------ |
| `pluginId` | `PluginIdEnum`      | Which plugin this handler belongs to |
| `events`   | `PluginEventType[]` | Which events trigger this handler    |

## The Interface

Implement [`IPluginEventHandler<T, TConfig>`](../reference/events#ipluginevthandler) where `T` is the event data type (usually `AppointmentEventData`) and `TConfig` is your plugin's config interface.

## Event Types

| Event                   | Fires when                  |
| ----------------------- | --------------------------- |
| `APPOINTMENT_CREATED`   | A new appointment is booked |
| `APPOINTMENT_CONFIRMED` | An appointment is confirmed |
| `APPOINTMENT_CANCELLED` | An appointment is cancelled |
| `APPOINTMENT_UPDATED`   | An appointment is modified  |

## Event Payload

The `event` parameter is a [`PluginEventPayload<T>`](../reference/events#plugineventpayload) containing the event type, timestamp, org/calendar IDs, the event data, and an [`EventActor`](../reference/events#eventactor).

## AppointmentEventData

For appointment events, `event.data` is an [`AppointmentEventData`](../reference/events#appointmenteventdata) object containing the appointment, calendar, form submission, organization info, and URLs. See the [Events reference](../reference/events#appointmenteventdata) for all sub-types and their fields.

## EventHandlerResult

Your handler must return an [`EventHandlerResult`](../reference/events#eventhandlerresult). When you return an `externalId`, the system automatically stores it via `PluginDataService` and logs it in the audit trail.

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
export class MyPluginAppointmentHandler implements IPluginEventHandler<
  AppointmentEventData,
  MyPluginConfig
> {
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
