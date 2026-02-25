---
title: API Reference
description: Complete reference for enums, decorators, interfaces, and import paths
---

# API Reference

## Enums

### PluginIdEnum

Each plugin registers a unique ID in this enum. Add your own entry when creating a new plugin (see [Quick Start](./quick-start)).

### PluginEventType

| Value                   | String                    |
|-------------------------|---------------------------|
| `APPOINTMENT_CREATED`   | `'appointment.created'`   |
| `APPOINTMENT_CONFIRMED` | `'appointment.confirmed'` |
| `APPOINTMENT_CANCELLED` | `'appointment.cancelled'` |
| `APPOINTMENT_UPDATED`   | `'appointment.updated'`   |

### PluginScope

| Value          | String           |
|----------------|------------------|
| `ORGANIZATION` | `'organization'` |
| `CALENDAR`     | `'calendar'`     |

### PluginCapability

| Value             | Description                               |
|-------------------|-------------------------------------------|
| `EVENT_HANDLER`   | Plugin has event handlers                 |
| `DATA_PROVIDER`   | Plugin provides data (e.g., availability) |
| `HEALTH_PROVIDER` | Plugin exposes a health check             |

### DataProviderType

| Value                   | Description                          |
|-------------------------|--------------------------------------|
| `CALENDAR_AVAILABILITY` | Provides busy slots for availability |

### PluginStatus

Defined in `infrastructure/services/plugin-registry.service.ts`.

| Value     | Description                                         |
|-----------|-----------------------------------------------------|
| `LOADING` | Initial state after discovery. `onLoad()` executing |
| `READY`   | Plugin is active and handles events/queries         |
| `ERROR`   | `onLoad()` failed. Plugin is skipped at runtime     |

## Decorators

| Decorator                     | Target | Metadata Interface       | Purpose                    |
|-------------------------------|--------|--------------------------|----------------------------|
| `@Plugin(pluginId)`           | Class  | `PluginIdEnum`           | Register a plugin class    |
| `@PluginEventHandler(meta)`   | Class  | `EventHandlerMetadata`   | Register an event handler  |
| `@PluginDataProvider(meta)`   | Class  | `DataProviderMetadata`   | Register a data provider   |
| `@PluginHealthProvider(meta)` | Class  | `HealthProviderMetadata` | Register a health provider |

### EventHandlerMetadata

```typescript
interface EventHandlerMetadata {
  pluginId: PluginIdEnum;
  events: PluginEventType[];
}
```

### DataProviderMetadata

```typescript
interface DataProviderMetadata {
  pluginId: PluginIdEnum;
  dataType: DataProviderType;
}
```

### HealthProviderMetadata

```typescript
interface HealthProviderMetadata {
  pluginId: PluginIdEnum;
  name: string;
  timeout?: number;
}
```

## Interfaces

### Plugin

```typescript
interface IPlugin {
  onLoad?(context: PluginContext): Promise<void> | void;
  onUnload?(context: PluginContext): Promise<void> | void;
  createManifest(lang?: string): PluginManifest;
}
```

### Event Handling

```typescript
interface IPluginEventHandler<T = unknown, TConfig = Record<string, unknown>> {
  handle(event: PluginEventPayload<T>, context: PluginContext<TConfig>): Promise<EventHandlerResult>;
}

interface PluginEventPayload<T = unknown> {
  eventType: PluginEventType;
  timestamp: Date;
  organizationId: string;
  calendarId?: string;
  data: T;
  actor: EventActor;
}

interface EventActor {
  type: 'user' | 'token' | 'system';
  userId?: string;
}

interface EventHandlerResult {
  success: boolean;
  externalId?: string;
  error?: string;
}

interface AppointmentEventData {
  appointment: Appointment;
  calendar: Calendar;
  reason?: string;
  formSubmission?: AppointmentFormSubmission;
  calendarForm?: AppointmentCalendarForm;
  organization?: AppointmentOrganization;
  urls?: AppointmentUrls;
}

// Key Appointment fields
interface Appointment {
  id: string;                          // UUID
  start: Date;                         // Start time
  end: Date;                           // End time
  status: 'pending' | 'confirmed' | 'cancelled';
  attendeeInfo: AttendeeInfo | null;   // { firstName?, lastName?, email?, phone? }
  cancellationReason: string | null;
  cancelledAt: Date | null;
  confirmedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

// Key Calendar fields
interface Calendar {
  id: string;                          // UUID
  name: string;
  slug: string;
  description: string | null;
  color: string | null;                // Hex color
  timezone: string;                    // IANA timezone, default 'UTC'
  isActive: boolean;
  visibility: 'private' | 'public';
  createdAt: Date;
}

interface AppointmentFormSubmission {
  id: string;
  data: Record<string, unknown>;
  extractedFields: ExtractedFields | null;
  metadata: SubmissionMetadata | null;
}

interface ExtractedFields {
  firstName?: string; lastName?: string;
  email?: string; phone?: string;
  startTime?: string; endTime?: string;
  appointmentType?: string; notes?: string;
  location?: string; company?: string; title?: string;
  [key: string]: unknown;
}

interface SubmissionMetadata {
  ip?: string; userAgent?: string; deviceType?: string;
  referrer?: string; locale?: string; timezone?: string;
  utmSource?: string; utmMedium?: string; utmCampaign?: string;
  [key: string]: unknown;
}
```

### Data Provider

```typescript
interface ICalendarAvailabilityProvider<TConfig = Record<string, unknown>> {
  getBusySlots(context: PluginContext<TConfig>, start: Date, end: Date): Promise<BusySlot[]>;
}

interface BusySlot {
  start: Date;
  end: Date;
  source: string;
  externalId?: string;
  subject?: string;
}
```

### Health Provider

```typescript
interface IPluginHealthProvider {
  checkHealth(): Promise<PluginHealthStatus>;
}

interface PluginHealthStatus {
  healthy: boolean;
  message?: string;
  details?: Record<string, unknown>;
}
```

### Plugin Context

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

interface PluginDataAccessor {
  get(appointmentId: string, key: string): Promise<unknown>;
  set(appointmentId: string, key: string, value: unknown): Promise<void>;
  delete(appointmentId: string, key?: string): Promise<void>;
  getAll(appointmentId: string): Promise<Record<string, unknown>>;
  findByValue(key: string, value: unknown): Promise<string | null>;
}

interface PluginInternalDataAccessor {
  get(): Promise<Record<string, unknown>>;
  update(data: Record<string, unknown>): Promise<void>;
  set(data: Record<string, unknown>): Promise<void>;
  clear(): Promise<void>;
}
```

### Manifest

```typescript
interface PluginManifest {
  id: PluginIdEnum | string;
  name: string;
  version: string;
  author: string;
  description?: string;
  longDescription?: string;
  scopes: PluginScope[];
  capabilities?: PluginCapability[];
  handledEvents?: PluginEventType[];
  providedData?: DataProviderType[];
  configSchema: {
    organization?: Record<string, ConfigField>;
    calendar?: Record<string, ConfigField>;
  };
}

interface ConfigField {
  type: 'string' | 'number' | 'boolean' | 'object' | 'array' | 'enum'
    | 'oauth' | 'textarea' | 'checkbox' | 'radio' | 'slider' | 'stepper' | 'url' | 'template';
  label?: string;
  required?: boolean;
  secret?: boolean;
  description?: string;
  default?: unknown;
  inheritsFrom?: string;
  options?: ConfigFieldOption[];
  dynamicOptions?: DynamicOptionsConfig;
  allowCustomValue?: boolean;
  oauthProvider?: string;
  oauthStatus?: OAuthFieldStatus;
  group?: string;
  placeholder?: string;
  min?: number;
  max?: number;
  step?: number;
  rows?: number;
  suffix?: string;
  hidden?: boolean;
  visibleWhen?: Record<string, unknown>;
  variables?: TemplateVariable[];
}

interface ConfigFieldOption {
  value: string;
  label: string;
  description?: string;
}

interface DynamicOptionsConfig {
  type: string;
  dependsOn?: string[];
}

interface TemplateVariable {
  key: string;
  label: string;
  group?: string;
}
```

### Optional Plugin Interfaces

```typescript
interface IDynamicOptionsProvider {
  getDynamicOptions(optionType: string, context: PluginContext): Promise<ConfigFieldOption[]>;
  getSupportedOptionTypes(): string[];
}

interface IOAuthStatusProvider {
  getOAuthStatus(context: PluginContext, provider: string): Promise<OAuthFieldStatus>;
}

interface OAuthFieldStatus {
  connected: boolean;
  email?: string;
  connectedAt?: string;
}
```

## Utilities

### Type Guards

Import from `infrastructure/utils/plugin-type-guards`.

```typescript
function isDynamicOptionsProvider(instance: IPlugin): instance is IPlugin & IDynamicOptionsProvider;
function isOAuthStatusProvider(instance: IPlugin): instance is IPlugin & IOAuthStatusProvider;
```

Used internally by `CalendarPluginsService` to detect whether a plugin supports dynamic options or OAuth status when resolving config schemas.

### Config Validation

Import from `infrastructure/utils/plugin-config.validator`.

```typescript
function validatePluginConfig(
  schema: Record<string, ConfigField>,
  config: Record<string, unknown>,
): ConfigValidationError[];

function assertValidPluginConfig(
  schema: Record<string, ConfigField>,
  config: Record<string, unknown>,
): void;

interface ConfigValidationError {
  field: string;
  message: string;
}
```

`assertValidPluginConfig` throws a `BadRequestException` if validation fails. These are called automatically when admins save plugin settings. Plugin developers do not need to call them directly.

## REST API

All plugin management is exposed via REST endpoints. Requests require authentication and appropriate permissions.

### Organization Plugins

Base path: `/organizations/:organizationId/plugins`

| Method   | Path         | Permission       | Description                                                |
|----------|--------------|------------------|------------------------------------------------------------|
| `GET`    | `/`          | `org.read`       | List all plugins with provisioning and installation status |
| `GET`    | `/:pluginId` | `org.read`       | Get plugin configuration for the organization              |
| `POST`   | `/:pluginId` | `plugins.manage` | Install plugin for the organization                        |
| `PATCH`  | `/:pluginId` | `plugins.manage` | Update plugin config or enabled state                      |
| `DELETE` | `/:pluginId` | `plugins.manage` | Uninstall plugin (cascades to all calendar configs)        |

### Calendar Plugins

Base path: `/organizations/:organizationId/calendars/:calendarId/plugins`

| Method   | Path         | Permission       | Description                                                                               |
|----------|--------------|------------------|-------------------------------------------------------------------------------------------|
| `GET`    | `/`          | `calendar.read`  | List all plugins with installation status for the calendar                                |
| `GET`    | `/:pluginId` | `calendar.read`  | Get plugin config (add `?resolveSchema=true` to resolve dynamic options and OAuth status) |
| `POST`   | `/:pluginId` | `plugins.manage` | Install plugin for the calendar                                                           |
| `PATCH`  | `/:pluginId` | `plugins.manage` | Update plugin config or enabled state                                                     |
| `DELETE` | `/:pluginId` | `plugins.manage` | Remove plugin from the calendar                                                           |

### Plugin Assets

Base path: `/plugins`

| Method | Path              | Auth   | Description                                  |
|--------|-------------------|--------|----------------------------------------------|
| `GET`  | `/:pluginId/icon` | Public | Get plugin icon (SVG or PNG), cached for 24h |

## Import Paths

All paths relative to `packages/api/src/modules/plugins/`.

| Symbol                          | Import Path                                           |
|---------------------------------|-------------------------------------------------------|
| `PluginIdEnum`                  | `constants/plugin.constants`                          |
| `PluginEventType`               | `constants/plugin.constants`                          |
| `PluginScope`                   | `constants/plugin.constants`                          |
| `PluginCapability`              | `constants/plugin.constants`                          |
| `DataProviderType`              | `constants/plugin.constants`                          |
| `Plugin`                        | `infrastructure/decorators/plugin.decorator`          |
| `PluginEventHandler`            | `infrastructure/decorators/event-handler.decorator`   |
| `PluginDataProvider`            | `infrastructure/decorators/data-provider.decorator`   |
| `PluginHealthProvider`          | `infrastructure/decorators/health-provider.decorator` |
| `BasePlugin`                    | `infrastructure/base-plugin`                          |
| `TranslateFunction`             | `infrastructure/base-plugin`                          |
| `IPlugin`                       | `infrastructure/interfaces/plugin.interface`          |
| `PluginManifest`                | `infrastructure/interfaces/plugin.interface`          |
| `ConfigField`                   | `infrastructure/interfaces/plugin.interface`          |
| `IDynamicOptionsProvider`       | `infrastructure/interfaces/plugin.interface`          |
| `IOAuthStatusProvider`          | `infrastructure/interfaces/plugin.interface`          |
| `IPluginEventHandler`           | `infrastructure/interfaces/event-handler.interface`   |
| `PluginEventPayload`            | `infrastructure/interfaces/event-handler.interface`   |
| `AppointmentEventData`          | `infrastructure/interfaces/event-handler.interface`   |
| `EventHandlerResult`            | `infrastructure/interfaces/event-handler.interface`   |
| `ICalendarAvailabilityProvider` | `infrastructure/interfaces/data-provider.interface`   |
| `BusySlot`                      | `infrastructure/interfaces/data-provider.interface`   |
| `IPluginHealthProvider`         | `infrastructure/interfaces/health-provider.interface` |
| `PluginHealthStatus`            | `infrastructure/interfaces/health-provider.interface` |
| `PluginContext`                 | `infrastructure/interfaces/plugin-context.interface`  |
| `PluginDataAccessor`            | `infrastructure/interfaces/plugin-context.interface`  |
| `PluginInternalDataAccessor`    | `infrastructure/interfaces/plugin-context.interface`  |
| `PluginStatus`                  | `infrastructure/services/plugin-registry.service`     |
| `EventHandlerMetadata`          | `infrastructure/decorators/event-handler.decorator`   |
| `DataProviderMetadata`          | `infrastructure/decorators/data-provider.decorator`   |
| `HealthProviderMetadata`        | `infrastructure/decorators/health-provider.decorator` |
