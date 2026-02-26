---
title: Events
description: Event handler interface and appointment event data types
---

# Events

## IPluginEventHandler

Implement this interface in your event handler class.

| Method   | Parameters                                                        | Returns                       | Description               |
| -------- | ----------------------------------------------------------------- | ----------------------------- | ------------------------- |
| `handle` | `event: PluginEventPayload<T>`, `context: PluginContext<TConfig>` | `Promise<EventHandlerResult>` | Process an incoming event |

::: details TypeScript Interface

```typescript
interface IPluginEventHandler<T = unknown, TConfig = Record<string, unknown>> {
  handle(
    event: PluginEventPayload<T>,
    context: PluginContext<TConfig>,
  ): Promise<EventHandlerResult>;
}
```

:::

## PluginEventPayload

The event envelope passed to `handle()`.

| Field            | Type              | Description                      |
| ---------------- | ----------------- | -------------------------------- |
| `eventType`      | `PluginEventType` | The type of event that occurred  |
| `timestamp`      | `Date`            | When the event was emitted       |
| `organizationId` | `string`          | Organization scope               |
| `calendarId?`    | `string`          | Calendar scope (if applicable)   |
| `data`           | `T`               | Event-specific payload (generic) |
| `actor`          | `EventActor`      | Who or what triggered the event  |

::: details TypeScript Interface

```typescript
interface PluginEventPayload<T = unknown> {
  eventType: PluginEventType;
  timestamp: Date;
  organizationId: string;
  calendarId?: string;
  data: T;
  actor: EventActor;
}
```

:::

## EventActor

Identifies who triggered the event.

| Field     | Type                            | Description                       |
| --------- | ------------------------------- | --------------------------------- |
| `type`    | `'user' \| 'token' \| 'system'` | How the event was triggered       |
| `userId?` | `string`                        | User ID (when `type` is `'user'`) |

::: details TypeScript Interface

```typescript
interface EventActor {
  type: 'user' | 'token' | 'system';
  userId?: string;
}
```

:::

## EventHandlerResult

Return value from `handle()`.

| Field         | Type      | Description                                             |
| ------------- | --------- | ------------------------------------------------------- |
| `success`     | `boolean` | Whether the handler completed successfully              |
| `externalId?` | `string`  | Optional external system ID to associate with the event |
| `error?`      | `string`  | Error message if `success` is `false`                   |

::: details TypeScript Interface

```typescript
interface EventHandlerResult {
  success: boolean;
  externalId?: string;
  error?: string;
}
```

:::

## AppointmentEventData

The `data` payload for all appointment events. Use `IPluginEventHandler<AppointmentEventData>` as your handler type.

| Field             | Type                        | Description                             |
| ----------------- | --------------------------- | --------------------------------------- |
| `appointment`     | `Appointment`               | The appointment record                  |
| `calendar`        | `Calendar`                  | The calendar the appointment belongs to |
| `reason?`         | `string`                    | Reason (e.g., for cancellation)         |
| `formSubmission?` | `AppointmentFormSubmission` | Submitted form data                     |
| `calendarForm?`   | `AppointmentCalendarForm`   | The form definition used                |
| `organization?`   | `AppointmentOrganization`   | The organization context                |
| `urls?`           | `AppointmentUrls`           | Action URLs for the appointment         |

::: details TypeScript Interface

```typescript
interface AppointmentEventData {
  appointment: Appointment;
  calendar: Calendar;
  reason?: string;
  formSubmission?: AppointmentFormSubmission;
  calendarForm?: AppointmentCalendarForm;
  organization?: AppointmentOrganization;
  urls?: AppointmentUrls;
}
```

:::

### Appointment

| Field                | Type                                      | Description                       |
| -------------------- | ----------------------------------------- | --------------------------------- |
| `id`                 | `string`                                  | Unique appointment ID             |
| `start`              | `Date`                                    | Start time                        |
| `end`                | `Date`                                    | End time                          |
| `status`             | `'pending' \| 'confirmed' \| 'cancelled'` | Current status                    |
| `attendeeInfo`       | `AttendeeInfo \| null`                    | Attendee contact information      |
| `cancellationReason` | `string \| null`                          | Why the appointment was cancelled |
| `cancelledAt`        | `Date \| null`                            | When it was cancelled             |
| `confirmedAt`        | `Date \| null`                            | When it was confirmed             |
| `createdAt`          | `Date`                                    | Creation timestamp                |
| `updatedAt`          | `Date`                                    | Last update timestamp             |

::: details TypeScript Interface

```typescript
interface Appointment {
  id: string;
  start: Date;
  end: Date;
  status: 'pending' | 'confirmed' | 'cancelled';
  attendeeInfo: AttendeeInfo | null;
  cancellationReason: string | null;
  cancelledAt: Date | null;
  confirmedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}
```

:::

### AttendeeInfo

| Field        | Type     | Description           |
| ------------ | -------- | --------------------- |
| `firstName?` | `string` | Attendee first name   |
| `lastName?`  | `string` | Attendee last name    |
| `email?`     | `string` | Attendee email        |
| `phone?`     | `string` | Attendee phone number |

::: details TypeScript Interface

```typescript
interface AttendeeInfo {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
}
```

:::

### Calendar

| Field         | Type                          | Description                           |
| ------------- | ----------------------------- | ------------------------------------- |
| `id`          | `string`                      | Unique calendar ID                    |
| `name`        | `string`                      | Calendar display name                 |
| `slug`        | `string`                      | URL-friendly identifier               |
| `description` | `string \| null`              | Optional description                  |
| `color`       | `string \| null`              | Display color                         |
| `timezone`    | `string`                      | IANA timezone (e.g., `Europe/Berlin`) |
| `isActive`    | `boolean`                     | Whether the calendar is active        |
| `visibility`  | `'private' \| 'organization'` | Visibility scope                      |
| `createdAt`   | `Date`                        | Creation timestamp                    |
| `updatedAt`   | `Date`                        | Last update timestamp                 |

::: details TypeScript Interface

```typescript
interface Calendar {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  color: string | null;
  timezone: string;
  isActive: boolean;
  visibility: 'private' | 'organization';
  createdAt: Date;
  updatedAt: Date;
}
```

:::

### AppointmentFormSubmission

| Field             | Type                         | Description            |
| ----------------- | ---------------------------- | ---------------------- |
| `id`              | `string`                     | Submission ID          |
| `data`            | `Record<string, unknown>`    | Raw form field values  |
| `extractedFields` | `ExtractedFields \| null`    | Parsed standard fields |
| `metadata`        | `SubmissionMetadata \| null` | Request metadata       |

::: details TypeScript Interface

```typescript
interface AppointmentFormSubmission {
  id: string;
  data: Record<string, unknown>;
  extractedFields: ExtractedFields | null;
  metadata: SubmissionMetadata | null;
}
```

:::

### ExtractedFields

| Field              | Type      | Description              |
| ------------------ | --------- | ------------------------ |
| `startTime?`       | `string`  | Parsed start time        |
| `endTime?`         | `string`  | Parsed end time          |
| `firstName?`       | `string`  | First name               |
| `lastName?`        | `string`  | Last name                |
| `email?`           | `string`  | Email address            |
| `phone?`           | `string`  | Phone number             |
| `appointmentType?` | `string`  | Type of appointment      |
| `notes?`           | `string`  | Additional notes         |
| `location?`        | `string`  | Location                 |
| `company?`         | `string`  | Company name             |
| `title?`           | `string`  | Title or subject         |
| `[key: string]`    | `unknown` | Additional custom fields |

::: details TypeScript Interface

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
  [key: string]: unknown;
}
```

:::

### SubmissionMetadata

| Field           | Type      | Description            |
| --------------- | --------- | ---------------------- |
| `ip?`           | `string`  | Client IP address      |
| `userAgent?`    | `string`  | Browser user agent     |
| `deviceType?`   | `string`  | Device type            |
| `referrer?`     | `string`  | HTTP referrer          |
| `utmSource?`    | `string`  | UTM source parameter   |
| `utmMedium?`    | `string`  | UTM medium parameter   |
| `utmCampaign?`  | `string`  | UTM campaign parameter |
| `locale?`       | `string`  | Client locale          |
| `timezone?`     | `string`  | Client timezone        |
| `[key: string]` | `unknown` | Additional metadata    |

::: details TypeScript Interface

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
  [key: string]: unknown;
}
```

:::

### AppointmentCalendarForm

| Field           | Type     | Description                      |
| --------------- | -------- | -------------------------------- |
| `id`            | `string` | Form definition ID               |
| `name`          | `string` | Form name                        |
| `slotDuration?` | `number` | Default slot duration in minutes |

::: details TypeScript Interface

```typescript
interface AppointmentCalendarForm {
  id: string;
  name: string;
  slotDuration?: number;
}
```

:::

### AppointmentOrganization

| Field  | Type     | Description       |
| ------ | -------- | ----------------- |
| `id`   | `string` | Organization ID   |
| `name` | `string` | Organization name |

::: details TypeScript Interface

```typescript
interface AppointmentOrganization {
  id: string;
  name: string;
}
```

:::

### AppointmentUrls

| Field              | Type     | Description                     |
| ------------------ | -------- | ------------------------------- |
| `confirmationUrl?` | `string` | URL to confirm the appointment  |
| `cancellationUrl?` | `string` | URL to cancel the appointment   |
| `dashboardUrl?`    | `string` | URL to the management dashboard |

::: details TypeScript Interface

```typescript
interface AppointmentUrls {
  confirmationUrl?: string;
  cancellationUrl?: string;
  dashboardUrl?: string;
}
```

:::
