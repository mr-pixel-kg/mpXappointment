---
title: Plugin Context
description: Runtime context providing config, data accessors, logging, and i18n
---

# Plugin Context

## PluginContext

Passed to lifecycle hooks (`onLoad`, `onUnload`), event handlers, and data providers.

| Field            | Type                         | Description                                                                                    |
| ---------------- | ---------------------------- | ---------------------------------------------------------------------------------------------- |
| `pluginId`       | `string`                     | Your plugin's registered ID                                                                    |
| `organizationId` | `string`                     | The organization this context is scoped to                                                     |
| `calendarId?`    | `string`                     | The calendar this context is scoped to (if calendar-level)                                     |
| `config`         | `TConfig`                    | Resolved configuration (merged from org + calendar). Use the generic `TConfig` for type safety |
| `logger`         | `Logger`                     | NestJS `Logger` instance scoped to your plugin                                                 |
| `data`           | `PluginDataAccessor`         | Per-appointment key-value storage                                                              |
| `internalData`   | `PluginInternalDataAccessor` | Plugin-scoped internal storage (not tied to appointments)                                      |
| `i18n`           | `PluginTranslator`           | Translation helper                                                                             |

::: details TypeScript Interface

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

:::

## PluginDataAccessor

Per-appointment key-value store. Use this to persist data linked to specific appointments (e.g., external IDs).

| Method        | Parameters                                               | Returns                            | Description                                                               |
| ------------- | -------------------------------------------------------- | ---------------------------------- | ------------------------------------------------------------------------- |
| `get`         | `appointmentId: string`, `key: string`                   | `Promise<unknown>`                 | Retrieve a single value by appointment ID and key                         |
| `set`         | `appointmentId: string`, `key: string`, `value: unknown` | `Promise<void>`                    | Store a value for an appointment under a key                              |
| `delete`      | `appointmentId: string`, `key?: string`                  | `Promise<void>`                    | Delete a specific key, or all data for an appointment if `key` is omitted |
| `getAll`      | `appointmentId: string`                                  | `Promise<Record<string, unknown>>` | Get all key-value pairs for an appointment                                |
| `findByValue` | `key: string`, `value: unknown`                          | `Promise<string \| null>`          | Find the appointment ID that has a specific key-value pair                |

::: details TypeScript Interface

```typescript
interface PluginDataAccessor {
  get(appointmentId: string, key: string): Promise<unknown>;
  set(appointmentId: string, key: string, value: unknown): Promise<void>;
  delete(appointmentId: string, key?: string): Promise<void>;
  getAll(appointmentId: string): Promise<Record<string, unknown>>;
  findByValue(key: string, value: unknown): Promise<string | null>;
}
```

:::

## PluginInternalDataAccessor

Plugin-scoped storage not tied to any appointment. Use for tokens, sync cursors, or other plugin state.

| Method   | Parameters                      | Returns                            | Description                                    |
| -------- | ------------------------------- | ---------------------------------- | ---------------------------------------------- |
| `get`    | —                               | `Promise<Record<string, unknown>>` | Retrieve all internal data                     |
| `update` | `data: Record<string, unknown>` | `Promise<void>`                    | Merge new data into the existing internal data |
| `set`    | `data: Record<string, unknown>` | `Promise<void>`                    | Replace all internal data                      |
| `clear`  | —                               | `Promise<void>`                    | Delete all internal data                       |

::: details TypeScript Interface

```typescript
interface PluginInternalDataAccessor {
  get(): Promise<Record<string, unknown>>;
  update(data: Record<string, unknown>): Promise<void>;
  set(data: Record<string, unknown>): Promise<void>;
  clear(): Promise<void>;
}
```

:::

## PluginTranslator

Provides translation support within your plugin at runtime.

| Method | Parameters                                        | Returns  | Description               |
| ------ | ------------------------------------------------- | -------- | ------------------------- |
| `t`    | `key: string`, `options?: PluginTranslateOptions` | `string` | Resolve a translation key |

::: details TypeScript Interface

```typescript
class PluginTranslator {
  t(key: string, options?: PluginTranslateOptions): string;
}
```

:::

## PluginTranslateOptions

| Field   | Type                      | Description                                                                       |
| ------- | ------------------------- | --------------------------------------------------------------------------------- |
| `lang?` | `string`                  | Override language (defaults to the fallback language `'en'`)                      |
| `args?` | `Record<string, unknown>` | Interpolation variables. Use `{varName}` placeholders in your translation strings |

::: details TypeScript Interface

```typescript
interface PluginTranslateOptions {
  lang?: string;
  args?: Record<string, unknown>;
}
```

:::
