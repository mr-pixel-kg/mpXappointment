---
title: Config Schema
description: Field types, visibility rules, dynamic options, templates, and validation
---

# Config Schema Reference

The `configSchema` in your manifest defines what settings admins and users can configure for your plugin. Fields can be defined at the organization level, the calendar level, or both.

## Structure

```typescript
configSchema: {
  organization?: Record<string, ConfigField>;  // org-level settings
  calendar?: Record<string, ConfigField>;       // per-calendar overrides
}
```

## ConfigField

| Property           | Type                      | Default | Description                                            |
|--------------------|---------------------------|---------|--------------------------------------------------------|
| `type`             | `string`                  | —       | Field type (see table below)                           |
| `label`            | `string`                  | —       | Display label                                          |
| `description`      | `string`                  | —       | Help text                                              |
| `required`         | `boolean`                 | `false` | Whether the field must have a value                    |
| `secret`           | `boolean`                 | `false` | Mask the value in the UI                               |
| `default`          | `unknown`                 | —       | Default value                                          |
| `placeholder`      | `string`                  | —       | Input placeholder text                                 |
| `group`            | `string`                  | —       | Group fields under a heading                           |
| `hidden`           | `boolean`                 | `false` | Hide from UI (skipped during validation too)           |
| `inheritsFrom`     | `string`                  | —       | Org-level field to inherit from (calendar fields only) |
| `options`          | `ConfigFieldOption[]`     | —       | Static options for `enum`/`radio` fields               |
| `dynamicOptions`   | `DynamicOptionsConfig`    | —       | Runtime-resolved options                               |
| `allowCustomValue` | `boolean`                 | `false` | Allow values not in options list                       |
| `oauthProvider`    | `string`                  | —       | OAuth provider name (for `oauth` fields)               |
| `visibleWhen`      | `Record<string, unknown>` | —       | Show only when other fields match                      |
| `variables`        | `TemplateVariable[]`      | —       | Available variables for `template` fields              |
| `min`              | `number`                  | —       | Minimum value (`number`/`slider`/`stepper`)            |
| `max`              | `number`                  | —       | Maximum value (`number`/`slider`/`stepper`)            |
| `step`             | `number`                  | —       | Step increment (`slider`/`stepper`)                    |
| `rows`             | `number`                  | —       | Number of rows (`textarea`)                            |
| `suffix`           | `string`                  | —       | Suffix label (`number`/`slider`/`stepper`)             |

## Field Types

| Type       | Renders as                      | Example use              |
|------------|---------------------------------|--------------------------|
| `string`   | Text input                      | API keys, names          |
| `number`   | Number input                    | Thresholds, limits       |
| `boolean`  | Toggle switch                   | Enable/disable features  |
| `enum`     | Dropdown select                 | Choose from options      |
| `radio`    | Radio buttons                   | Small option set         |
| `checkbox` | Checkbox                        | Agreement, opt-in        |
| `textarea` | Multi-line text                 | Templates, long text     |
| `url`      | URL input (validated)           | Webhook URLs, endpoints  |
| `template` | Text input with variable picker | Message templates        |
| `slider`   | Range slider                    | Numeric ranges           |
| `stepper`  | +/- stepper                     | Small numeric values     |
| `object`   | JSON editor                     | Complex nested config    |
| `array`    | List editor                     | Multiple values          |
| `oauth`    | OAuth connect button            | External account linking |

## Scopes and Inheritance

Plugins with both `ORGANIZATION` and `CALENDAR` scopes can define fields at both levels. Calendar fields can inherit from org fields using `inheritsFrom`:

```typescript{15}
configSchema: {
  organization: {
    webhookUrl: {
      type: 'url',
      required: true,
      label: t('config.webhookUrl.label'),
    },
  },
  calendar: {
    calendarWebhookUrl: {
      type: 'url',
      required: false,
      label: t('config.calendarWebhookUrl.label'),
      description: 'Leave empty to use the organization default.',
      inheritsFrom: 'webhookUrl',
    },
  },
}
```

```mermaid
flowchart LR
    MD["Manifest Defaults"] --> OC["Organization Config"]
    OC --> CC["Calendar Config"]
    CC --> EC["Effective Config"]
    OC -.->|inheritsFrom| CC
```

When config is resolved at runtime:
1. If `calendarWebhookUrl` has a value, use it
2. If `calendarWebhookUrl` is undefined and `inheritsFrom` is set, use `webhookUrl` from org config

This lets admins set a default at the org level while allowing per-calendar overrides.

## Conditional Visibility

Use `visibleWhen` to show a field only when other fields have specific values:

```typescript
targetCalendarId: {
  type: 'enum',
  label: t('config.targetCalendar.label'),
  visibleWhen: { syncEnabled: true },  // only visible when syncEnabled is true
  dynamicOptions: { type: 'calendars' },
}
```

Multiple conditions use AND logic. All must match for the field to be visible.

During validation, fields hidden by `visibleWhen` are skipped.

## Dynamic Options

For `enum` fields whose options depend on runtime data (e.g., a list of external calendars), use `dynamicOptions`:

```typescript
// In your config schema
targetCalendarId: {
  type: 'enum',
  label: 'Target Calendar',
  dynamicOptions: {
    type: 'calendars',          // option type identifier
    dependsOn: ['syncEnabled'], // re-fetch when these fields change
  },
}
```

Then implement `IDynamicOptionsProvider` on your plugin class:

```typescript
@Injectable()
@Plugin(PluginIdEnum.MY_PLUGIN)
export class MyPlugin extends BasePlugin implements IDynamicOptionsProvider {
  async getDynamicOptions(
    optionType: string,
    context: PluginContext,
  ): Promise<ConfigFieldOption[]> {
    if (optionType === 'calendars') {
      const calendars = await this.fetchCalendars(context);
      return calendars.map((cal) => ({
        value: cal.id,
        label: cal.name,
      }));
    }
    return [];
  }

  getSupportedOptionTypes(): string[] {
    return ['calendars'];
  }
}
```

### ConfigFieldOption

```typescript
interface ConfigFieldOption {
  value: string;   // stored value
  label: string;   // display label
  description?: string;
}
```

## Template Variables

For `template` type fields, define available variables that users can insert:

```typescript
messageTemplate: {
  type: 'template',
  label: t('config.messageTemplate.label'),
  variables: [
    { key: 'appointeeName', label: t('config.variables.appointeeName'), group: 'Appointee' },
    { key: 'date', label: t('config.variables.date'), group: 'Appointment' },
    { key: 'time', label: t('config.variables.time'), group: 'Appointment' },
    { key: 'calendarName', label: t('config.variables.calendarName'), group: 'Context' },
  ],
}
```

Variables are shown as insertable chips in the UI. The `group` property organizes them into categories.

### TemplateVariable

```typescript
interface TemplateVariable {
  key: string;     // variable identifier used in the template
  label: string;   // display label in the UI
  group?: string;  // grouping category
}
```

## Field Grouping

Use the `group` property to visually group related fields:

```typescript
webhookUrl: {
  type: 'url',
  label: 'Webhook URL',
  group: t('config.groups.connection'),  // → "Connection"
},
notifyOnCreated: {
  type: 'boolean',
  label: 'Notify on Created',
  group: t('config.groups.notifications'),  // → "Notifications"
},
```

Fields with the same `group` value are rendered together under a shared heading.

## Validation

Config is automatically validated when an admin saves settings. The validator checks:

- **Required fields**: must have a non-empty value
- **Type correctness**: numbers are numbers, booleans are booleans, URLs are valid
- **Enum values**: must be in the options list (unless `allowCustomValue` is true)
- **Min/max bounds**: for number fields
- **Conditional visibility**: fields hidden by `visibleWhen` are skipped
- **Hidden/OAuth fields**: always skipped

Invalid config produces a `400 Bad Request` with field-level error messages:

```json
{
  "message": "Plugin configuration is invalid",
  "errors": {
    "webhookUrl": "Webhook URL is required",
    "threshold": "Threshold must be at least 1"
  }
}
```

### Validation Functions

Two utility functions are available in `infrastructure/utils/plugin-config.validator`:

```typescript
function validatePluginConfig(
  schema: Record<string, ConfigField>,
  config: Record<string, unknown>,
): ConfigValidationError[];

function assertValidPluginConfig(
  schema: Record<string, ConfigField>,
  config: Record<string, unknown>,
): void;
```

| Function                  | Returns                              | Throws                           |
|---------------------------|--------------------------------------|----------------------------------|
| `validatePluginConfig`    | Array of `{ field, message }` errors | Never                            |
| `assertValidPluginConfig` | Nothing                              | `BadRequestException` if invalid |

::: info
These are called automatically by `OrganizationPluginsService` and `CalendarPluginsService` when admin saves settings. Plugin developers do not need to call them directly.
:::
