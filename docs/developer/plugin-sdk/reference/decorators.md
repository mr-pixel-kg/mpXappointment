---
title: Decorators
description: Class decorators for registering plugins, event handlers, data providers, and health providers
---

# Decorators

| Decorator                     | Target | Metadata Interface       | Purpose                    |
| ----------------------------- | ------ | ------------------------ | -------------------------- |
| `@Plugin(pluginId)`           | Class  | `PluginIdEnum`           | Register a plugin class    |
| `@PluginEventHandler(meta)`   | Class  | `EventHandlerMetadata`   | Register an event handler  |
| `@PluginDataProvider(meta)`   | Class  | `DataProviderMetadata`   | Register a data provider   |
| `@PluginHealthProvider(meta)` | Class  | `HealthProviderMetadata` | Register a health provider |

## EventHandlerMetadata

| Field      | Type                | Description                            |
| ---------- | ------------------- | -------------------------------------- |
| `pluginId` | `PluginIdEnum`      | The plugin this handler belongs to     |
| `events`   | `PluginEventType[]` | Event types this handler subscribes to |

::: details TypeScript Interface

```typescript
interface EventHandlerMetadata {
  pluginId: PluginIdEnum;
  events: PluginEventType[];
}
```

:::

## DataProviderMetadata

| Field      | Type               | Description                           |
| ---------- | ------------------ | ------------------------------------- |
| `pluginId` | `PluginIdEnum`     | The plugin this provider belongs to   |
| `dataType` | `DataProviderType` | The type of data this provider serves |

::: details TypeScript Interface

```typescript
interface DataProviderMetadata {
  pluginId: PluginIdEnum;
  dataType: DataProviderType;
}
```

:::

## HealthProviderMetadata

| Field      | Type           | Description                                    |
| ---------- | -------------- | ---------------------------------------------- |
| `pluginId` | `PluginIdEnum` | The plugin this provider belongs to            |
| `name`     | `string`       | Human-readable name for this health check      |
| `timeout?` | `number`       | Timeout in milliseconds (defaults to platform) |

::: details TypeScript Interface

```typescript
interface HealthProviderMetadata {
  pluginId: PluginIdEnum;
  name: string;
  timeout?: number;
}
```

:::
