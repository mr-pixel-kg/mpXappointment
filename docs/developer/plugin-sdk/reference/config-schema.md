---
title: Config Schema
description: Configuration field types, dynamic options, and OAuth interfaces
---

# Config Schema

## ConfigField

Defines a single configuration field in your plugin's `configSchema`.

| Property            | Type                      | Applies to                    | Description                                                        |
| ------------------- | ------------------------- | ----------------------------- | ------------------------------------------------------------------ |
| `type`              | `ConfigFieldType`         | All                           | Field type. Determines the UI widget rendered in the dashboard     |
| `label?`            | `string`                  | All                           | Human-readable label                                               |
| `required?`         | `boolean`                 | All                           | Whether the field must have a value                                |
| `secret?`           | `boolean`                 | All                           | If `true`, value is masked in the UI                               |
| `description?`      | `string`                  | All                           | Help text shown below the field                                    |
| `default?`          | `unknown`                 | All                           | Default value when no value is set                                 |
| `inheritsFrom?`     | `string`                  | All                           | Key of the org-level field this calendar-level field inherits from |
| `options?`          | `ConfigFieldOption[]`     | `enum`, `radio`, `checkbox`   | Static list of options                                             |
| `dynamicOptions?`   | `DynamicOptionsConfig`    | `enum`                        | Load options dynamically via `IDynamicOptionsProvider`             |
| `allowCustomValue?` | `boolean`                 | `enum`                        | Allow values not in the options list                               |
| `oauthProvider?`    | `string`                  | `oauth`                       | OAuth provider identifier                                          |
| `oauthStatus?`      | `OAuthFieldStatus`        | `oauth`                       | Current OAuth connection status                                    |
| `group?`            | `string`                  | All                           | Group label for organizing fields in the UI                        |
| `placeholder?`      | `string`                  | `string`, `textarea`, `url`   | Placeholder text                                                   |
| `min?`              | `number`                  | `number`, `slider`, `stepper` | Minimum value                                                      |
| `max?`              | `number`                  | `number`, `slider`, `stepper` | Maximum value                                                      |
| `step?`             | `number`                  | `slider`, `stepper`           | Step increment                                                     |
| `rows?`             | `number`                  | `textarea`                    | Number of text rows                                                |
| `suffix?`           | `string`                  | `number`, `slider`, `stepper` | Unit suffix (e.g., `'minutes'`)                                    |
| `hidden?`           | `boolean`                 | All                           | Hide field from the UI (skips validation too)                      |
| `visibleWhen?`      | `Record<string, unknown>` | All                           | Show field only when other fields match specified values           |
| `variables?`        | `TemplateVariable[]`      | `template`                    | Available template variables for interpolation                     |

**ConfigFieldType**: one of: `'string'` | `'number'` | `'boolean'` | `'object'` | `'array'` | `'enum'` | `'oauth'` | `'textarea'` | `'checkbox'` | `'radio'` | `'slider'` | `'stepper'` | `'url'` | `'template'`

::: details TypeScript Interface

```typescript
interface ConfigField {
  type:
    | 'string'
    | 'number'
    | 'boolean'
    | 'object'
    | 'array'
    | 'enum'
    | 'oauth'
    | 'textarea'
    | 'checkbox'
    | 'radio'
    | 'slider'
    | 'stepper'
    | 'url'
    | 'template';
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
```

:::

## ConfigFieldOption

| Field          | Type     | Description                        |
| -------------- | -------- | ---------------------------------- |
| `value`        | `string` | The stored value                   |
| `label`        | `string` | Display label in the UI            |
| `description?` | `string` | Optional help text for this option |

::: details TypeScript Interface

```typescript
interface ConfigFieldOption {
  value: string;
  label: string;
  description?: string;
}
```

:::

## DynamicOptionsConfig

| Field        | Type       | Description                                                        |
| ------------ | ---------- | ------------------------------------------------------------------ |
| `type`       | `string`   | Identifier passed to `IDynamicOptionsProvider.getDynamicOptions()` |
| `dependsOn?` | `string[]` | Config field keys whose values are needed to resolve options       |

::: details TypeScript Interface

```typescript
interface DynamicOptionsConfig {
  type: string;
  dependsOn?: string[];
}
```

:::

## TemplateVariable

| Field    | Type     | Description                                |
| -------- | -------- | ------------------------------------------ |
| `key`    | `string` | Variable key used in template placeholders |
| `label`  | `string` | Human-readable label shown in the UI       |
| `group?` | `string` | Optional group for organizing variables    |

::: details TypeScript Interface

```typescript
interface TemplateVariable {
  key: string;
  label: string;
  group?: string;
}
```

:::

## OAuthFieldStatus

| Field          | Type      | Description                          |
| -------------- | --------- | ------------------------------------ |
| `connected`    | `boolean` | Whether OAuth is currently connected |
| `email?`       | `string`  | Connected account email              |
| `connectedAt?` | `string`  | ISO timestamp of connection          |

::: details TypeScript Interface

```typescript
interface OAuthFieldStatus {
  connected: boolean;
  email?: string;
  connectedAt?: string;
}
```

:::

## IDynamicOptionsProvider

Implement this optional interface on your plugin class to provide dynamic options at runtime.

| Method                    | Parameters                                     | Returns                        | Description                    |
| ------------------------- | ---------------------------------------------- | ------------------------------ | ------------------------------ |
| `getDynamicOptions`       | `optionType: string`, `context: PluginContext` | `Promise<ConfigFieldOption[]>` | Fetch options for a field type |
| `getSupportedOptionTypes` | —                                              | `string[]`                     | List supported option type IDs |

::: details TypeScript Interface

```typescript
interface IDynamicOptionsProvider {
  getDynamicOptions(optionType: string, context: PluginContext): Promise<ConfigFieldOption[]>;
  getSupportedOptionTypes(): string[];
}
```

:::

## IOAuthStatusProvider

Implement this optional interface on your plugin class to report OAuth connection status.

| Method           | Parameters                                   | Returns                     | Description                   |
| ---------------- | -------------------------------------------- | --------------------------- | ----------------------------- |
| `getOAuthStatus` | `context: PluginContext`, `provider: string` | `Promise<OAuthFieldStatus>` | Check OAuth connection status |

::: details TypeScript Interface

```typescript
interface IOAuthStatusProvider {
  getOAuthStatus(context: PluginContext, provider: string): Promise<OAuthFieldStatus>;
}
```

:::
