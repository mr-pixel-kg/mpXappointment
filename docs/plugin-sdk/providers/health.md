---
title: Health Providers
description: Expose health check endpoints for monitoring plugin external dependencies
---

# Health Providers

Health providers expose a health check endpoint for monitoring plugin dependencies (APIs, databases, external services).

## Decorator

```typescript
@PluginHealthProvider({
  pluginId: PluginIdEnum.MY_PLUGIN,
  name: 'My External Service',
  timeout: 10000,
})
```

| Property   | Type           | Required | Description                            |
|------------|----------------|----------|----------------------------------------|
| `pluginId` | `PluginIdEnum` | yes      | Which plugin this belongs to           |
| `name`     | `string`       | yes      | Display name in health check responses |
| `timeout`  | `number`       | no       | Timeout in ms (default: 5000)          |

## Interface

```typescript
export interface IPluginHealthProvider {
  checkHealth(): Promise<PluginHealthStatus>;
}
```

Unlike other providers, health providers do **not** receive a `PluginContext`. They check general service availability, not org/calendar-scoped data.

## PluginHealthStatus

| Field     | Type                      | Required | Description                       |
|-----------|---------------------------|----------|-----------------------------------|
| `healthy` | `boolean`                 | yes      | Whether the dependency is healthy |
| `message` | `string`                  | no       | Human-readable status message     |
| `details` | `Record<string, unknown>` | no       | Additional diagnostic data        |

## Example

```typescript
@Injectable()
@PluginHealthProvider({
  pluginId: PluginIdEnum.MY_PLUGIN,
  name: 'My External Service',
  timeout: 10000,
})
export class MyHealthProvider implements IPluginHealthProvider {
  async checkHealth(): Promise<PluginHealthStatus> {
    try {
      const response = await fetch('https://api.example.com/health', {
        signal: AbortSignal.timeout(5000),
      });

      if (!response.ok) {
        return {
          healthy: false,
          message: `API returned ${response.status}`,
          details: { statusCode: response.status },
        };
      }
    } catch (error) {
      return {
        healthy: false,
        message: 'Cannot reach external API',
        details: { error: error instanceof Error ? error.message : 'Unknown' },
      };
    }

    return {
      healthy: true,
      message: 'External API reachable',
    };
  }
}
```

## How Health Checks Work

The `PluginInvokerService`:

1. Queries `PluginRegistryService` for all discovered `@PluginHealthProvider` classes
2. On each check, verifies the plugin is in `READY` state
3. Races `checkHealth()` against the configured `timeout`
4. Returns results for all providers via `checkAllHealth()`

::: info Timeout behavior
If your `checkHealth()` takes longer than the configured `timeout`, the check is reported as unhealthy with a timeout message. Set your own `AbortSignal.timeout()` inside the check to be slightly shorter than the decorator timeout for cleaner error messages.
:::
