---
title: Manifest
description: Define your plugin's metadata, scopes, and config schema
---

# Manifest

The manifest describes your plugin to the system and the UI. It is returned by the `defineManifest(t)` method on your [plugin class](./plugin-class), which receives a translate function `t` for [i18n](./i18n) support.

## Fields

| Field             | Type                 | Required | Description                                 |
| ----------------- | -------------------- | -------- | ------------------------------------------- |
| `name`            | `string`             | yes      | Display name                                |
| `version`         | `string`             | yes      | Semver version                              |
| `author`          | `string`             | yes      | Author name                                 |
| `description`     | `string`             | no       | Short description                           |
| `longDescription` | `string`             | no       | Detailed description                        |
| `scopes`          | `PluginScope[]`      | yes      | `ORGANIZATION`, `CALENDAR`, or both         |
| `capabilities`    | `PluginCapability[]` | no       | Auto-inferred from decorators               |
| `handledEvents`   | `PluginEventType[]`  | no       | Auto-inferred from event handlers           |
| `providedData`    | `DataProviderType[]` | no       | Auto-inferred from data providers           |
| `configSchema`    | `object`             | yes      | Config fields for org and/or calendar level |

::: tip
`capabilities`, `handledEvents`, and `providedData` are auto-inferred from your decorators. You only need to set them manually if you want to override the inferred values.
:::

## Factory Pattern

Keep the manifest in a separate file for clarity:

```typescript
// my-plugin.manifest.ts
export function createMyPluginManifest(t: TranslateFunction): Omit<PluginManifest, 'id'> {
  return {
    name: t('manifest.name'),
    version: '1.0.0',
    author: 'Your Name',
    description: t('manifest.description'),
    scopes: [PluginScope.ORGANIZATION],
    configSchema: {
      /* ... */
    },
  };
}
```

```typescript
// my-plugin.plugin.ts
protected defineManifest(t: TranslateFunction): Omit<PluginManifest, 'id'> {
  return createMyPluginManifest(t);
}
```

The `id` field is added automatically from the `@Plugin` decorator, so `defineManifest` returns `Omit<PluginManifest, 'id'>`.

## Scopes

Scopes determine where your plugin can be installed and configured:

| Scope          | Meaning                                        |
| -------------- | ---------------------------------------------- |
| `ORGANIZATION` | Plugin is configured at the organization level |
| `CALENDAR`     | Plugin is configured per calendar              |

Plugins with both scopes can define config fields at both levels, with calendar fields optionally inheriting from org fields via `inheritsFrom`. See [Config Schema > Scopes and Inheritance](./config-schema#scopes-and-inheritance) for details.

## Config Schema

The `configSchema` property defines what settings admins can configure. It is covered in detail in the [Config Schema](./config-schema) guide.

```typescript
configSchema: {
  organization: {
    apiKey: {
      type: 'string',
      required: true,
      secret: true,
      label: t('config.apiKey.label'),
    },
  },
  calendar: {
    syncEnabled: {
      type: 'boolean',
      label: t('config.syncEnabled.label'),
      default: true,
    },
  },
}
```
