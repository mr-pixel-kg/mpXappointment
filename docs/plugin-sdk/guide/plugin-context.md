---
title: Plugin Context
description: Config resolution, data storage, internal data, and translations API
---

# Plugin Context

The `PluginContext` is passed to event handlers, data providers, and lifecycle hooks. It provides access to config, storage, logging, and translations, all scoped to the current plugin and organization/calendar.

## Properties

```typescript
interface PluginContext<TConfig = Record<string, unknown>> {
  pluginId: string;
  organizationId: string;
  calendarId?: string;
  config: TConfig;
  logger: Logger;
  data: PluginDataAccessor;
  internalData: PluginInternalDataAccessor;
  i18n: PluginTranslator;
}
```

| Property         | Type                         | Description                                                |
|------------------|------------------------------|------------------------------------------------------------|
| `pluginId`       | `string`                     | Your plugin's ID                                           |
| `organizationId` | `string`                     | Current organization UUID                                  |
| `calendarId`     | `string?`                    | Current calendar UUID (undefined for org-level operations) |
| `config`         | `TConfig`                    | Effective config after org + calendar merge                |
| `logger`         | `Logger`                     | NestJS Logger scoped to `Plugin:<pluginId>`                |
| `data`           | `PluginDataAccessor`         | Appointment-scoped key-value store                         |
| `internalData`   | `PluginInternalDataAccessor` | Plugin-level storage (OAuth tokens, sync state)            |
| `i18n`           | `PluginTranslator`           | Translation function                                       |

## Typing Your Config

Define an interface for your plugin's config and use it as the generic parameter:

```typescript
interface MyPluginConfig {
  apiKey?: string;
  webhookUrl?: string;
}

async handle(
  event: PluginEventPayload<AppointmentEventData>,
  ctx: PluginContext<MyPluginConfig>,
): Promise<EventHandlerResult> {
  const url = ctx.config.webhookUrl; // typed as string | undefined
}
```

## Config Resolution

::: info
The `config` property contains the effective config after merging manifest defaults, organization settings, and calendar overrides. Calendar fields can inherit from org-level fields via `inheritsFrom`.

See [Config Schema > Scopes and Inheritance](./config-schema#scopes-and-inheritance) for full details.
:::

## Data Model

The plugin system uses three database entities for persistent storage:

```mermaid
erDiagram
    Organization ||--o{ OrganizationPluginConfig : "has"
    OrganizationPluginConfig ||--o{ CalendarPluginConfig : "parent"
    Calendar ||--o{ CalendarPluginConfig : "has"
    Appointment ||--o{ PluginData : "has"

    OrganizationPluginConfig {
        uuid id PK
        enum pluginId
        boolean isEnabled
        jsonb config
        jsonb internalData
        timestamp createdAt
        timestamp updatedAt
    }

    CalendarPluginConfig {
        uuid id PK
        enum pluginId
        boolean isEnabled
        jsonb config
        jsonb internalData
        timestamp createdAt
        timestamp updatedAt
    }

    PluginData {
        uuid id PK
        enum pluginId
        varchar key
        jsonb value
        timestamp createdAt
        timestamp updatedAt
    }
```

| Entity                     | Unique constraint              | Purpose                                                                              |
|----------------------------|--------------------------------|--------------------------------------------------------------------------------------|
| `OrganizationPluginConfig` | `(organization, pluginId)`     | Stores per-org plugin installation, enabled state, public config, and internal data  |
| `CalendarPluginConfig`     | `(calendar, pluginId)`         | Stores per-calendar plugin installation; linked to parent `OrganizationPluginConfig` |
| `PluginData`               | `(pluginId, appointment, key)` | Appointment-scoped key-value store for external IDs and handler metadata             |

The `config` column stores admin-configured settings (exposed in API responses). The `internalData` column stores plugin-managed state like OAuth tokens (excluded from API responses via `@Exclude()`).

## data: Appointment-Scoped Storage

The `data` accessor provides a key-value store scoped to your plugin and a specific appointment. Data is persisted in the `plugin_data` table.

```typescript
interface PluginDataAccessor {
  get(appointmentId: string, key: string): Promise<unknown>;
  set(appointmentId: string, key: string, value: unknown): Promise<void>;
  delete(appointmentId: string, key?: string): Promise<void>;
  getAll(appointmentId: string): Promise<Record<string, unknown>>;
  findByValue(key: string, value: unknown): Promise<string | null>;
}
```

| Method                           | Description                                    |
|----------------------------------|------------------------------------------------|
| `get(appointmentId, key)`        | Retrieve a single value                        |
| `set(appointmentId, key, value)` | Store a value (upserts)                        |
| `delete(appointmentId, key?)`    | Delete one key or all keys for the appointment |
| `getAll(appointmentId)`          | Get all key-value pairs for the appointment    |
| `findByValue(key, value)`        | Find appointment ID by a stored key-value pair |

### Common patterns

**Store an external ID after creating a resource:**

```typescript
async handle(event, ctx): Promise<EventHandlerResult> {
  const externalId = await createExternalEvent(event.data);
  // Option 1: auto-persisted via result
  return { success: true, externalId };
  // Option 2: manual storage for additional data
  await ctx.data.set(event.data.appointment.id, 'externalEventId', externalId);
}
```

**Look up an appointment by external ID:**

```typescript
const appointmentId = await ctx.data.findByValue('externalEventId', externalId);
```

## internalData: Plugin-Level Storage

The `internalData` accessor stores data at the organization or calendar level (not tied to a specific appointment). It's scoped based on whether `calendarId` is present in the context.

```typescript
interface PluginInternalDataAccessor {
  get(): Promise<Record<string, unknown>>;
  update(data: Record<string, unknown>): Promise<void>;
  set(data: Record<string, unknown>): Promise<void>;
  clear(): Promise<void>;
}
```

| Method         | Description                                  |
|----------------|----------------------------------------------|
| `get()`        | Retrieve all internal data                   |
| `update(data)` | Merge new data into existing (shallow merge) |
| `set(data)`    | Replace all internal data                    |
| `clear()`      | Remove all internal data                     |

### Use cases

- **OAuth tokens**: store access/refresh tokens per org or calendar
- **Sync cursors**: track last sync timestamp
- **Connection state**: store external account IDs

```typescript
// Store OAuth tokens
await ctx.internalData.update({
  accessToken: tokens.access_token,
  refreshToken: tokens.refresh_token,
  expiresAt: tokens.expires_at,
});

// Read tokens
const data = await ctx.internalData.get();
const accessToken = data.accessToken as string;
```

### Scoping

The accessor automatically routes to the correct storage based on the context:

```mermaid
flowchart LR
    CTX["PluginContext"] --> CHECK{{"calendarId present?"}}
    CHECK -->|Yes| CAL["CalendarPluginConfig.internalData"]
    CHECK -->|No| ORG["OrganizationPluginConfig.internalData"]
```

| Context has `calendarId`? | Storage location                                               |
|---------------------------|----------------------------------------------------------------|
| Yes                       | `CalendarPluginConfig.internalData` for that calendar + plugin |
| No                        | `OrganizationPluginConfig.internalData` for that org + plugin  |

## i18n Translations

The `i18n` property is a `PluginTranslator` instance scoped to your plugin's translations.

```typescript
class PluginTranslator {
  t(key: string, options?: { lang?: string; args?: Record<string, unknown> }): string;
}
```

### Usage

```typescript
// Simple key
ctx.i18n.t('notifications.created');  // → "Appointment created"

// With language
ctx.i18n.t('notifications.created', { lang: 'de' });  // → "Termin erstellt"

// With interpolation
ctx.i18n.t('notifications.greeting', { args: { name: 'John' } });
// "Hello {name}" → "Hello John"
```

### Resolution order

1. Requested language (e.g., `de`)
2. Fallback language (`en`)
3. The key itself (if no translation found)

Dot-notation keys resolve nested JSON paths: `config.apiKey.label` resolves to `{ config: { apiKey: { label: "..." } } }`.

For using translations in your manifest (via the `t` function), see [i18n > In the Manifest](./i18n#in-the-manifest).
