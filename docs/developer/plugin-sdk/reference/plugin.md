---
title: Plugin & Manifest
description: Base plugin class, plugin interface, and manifest definition
---

# Plugin & Manifest

## IPlugin

The core interface every plugin must satisfy.

| Method           | Returns                 | Description                                        |
| ---------------- | ----------------------- | -------------------------------------------------- |
| `onLoad?`        | `Promise<void> \| void` | Called when the plugin is loaded. Setup logic here |
| `onUnload?`      | `Promise<void> \| void` | Called when the plugin is unloaded. Cleanup here   |
| `createManifest` | `PluginManifest`        | Returns the plugin manifest for the given language |

::: details TypeScript Interface

```typescript
interface IPlugin {
  onLoad?(context: PluginContext): Promise<void> | void;
  onUnload?(context: PluginContext): Promise<void> | void;
  createManifest(lang?: string): PluginManifest;
}
```

:::

## BasePlugin

The recommended abstract base class. Handles manifest creation with i18n support automatically.

Override `defineManifest(t)` to return your manifest. The `id` is injected automatically from your `@Plugin()` decorator. Use the `t` function to translate labels and descriptions.

| Member           | Type                                                   | Description                                       |
| ---------------- | ------------------------------------------------------ | ------------------------------------------------- |
| `defineManifest` | `(t: TranslateFunction) => Omit<PluginManifest, 'id'>` | Abstract: return your manifest definition         |
| `createManifest` | `(lang?: string) => PluginManifest`                    | Calls `defineManifest` with a scoped translate fn |
| `onLoad?`        | `(context: PluginContext) => void \| Promise<void>`    | Optional lifecycle hook                           |
| `onUnload?`      | `(context: PluginContext) => void \| Promise<void>`    | Optional lifecycle hook                           |

::: details TypeScript Interface

```typescript
abstract class BasePlugin implements IPlugin {
  protected abstract defineManifest(t: TranslateFunction): Omit<PluginManifest, 'id'>;

  createManifest(lang?: string): PluginManifest;
  onLoad?(context: PluginContext): void | Promise<void>;
  onUnload?(context: PluginContext): void | Promise<void>;
}
```

:::

## TranslateFunction

Passed to `defineManifest()`. Resolves translation keys registered via your plugin's i18n files for the requested language.

| Parameter   | Type     | Description              |
| ----------- | -------- | ------------------------ |
| `key`       | `string` | The translation key      |
| **Returns** | `string` | The resolved translation |

::: details TypeScript Interface

```typescript
type TranslateFunction = (key: string) => string;
```

:::

## PluginManifest

| Field              | Type                           | Description                                                                 |
| ------------------ | ------------------------------ | --------------------------------------------------------------------------- |
| `id`               | `PluginIdEnum \| string`       | Auto-injected by `BasePlugin`. Matches your `@Plugin()` decorator value     |
| `name`             | `string`                       | Human-readable plugin name                                                  |
| `version`          | `string`                       | Semver version string                                                       |
| `author`           | `string`                       | Author name                                                                 |
| `description?`     | `string`                       | Short description shown in the plugin list                                  |
| `longDescription?` | `string`                       | Detailed description shown on the plugin detail page                        |
| `scopes`           | `PluginScope[]`                | Which scopes this plugin operates at (`ORGANIZATION`, `CALENDAR`)           |
| `capabilities?`    | `PluginCapability[]`           | Declared capabilities (`EVENT_HANDLER`, `DATA_PROVIDER`, `HEALTH_PROVIDER`) |
| `handledEvents?`   | `PluginEventType[]`            | Which event types the plugin handles                                        |
| `providedData?`    | `DataProviderType[]`           | Which data types the plugin provides                                        |
| `configSchema`     | `{ organization?, calendar? }` | Configuration fields per scope. See [Config Schema](./config-schema)        |

::: details TypeScript Interface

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
```

:::
