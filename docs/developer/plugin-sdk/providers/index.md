---
title: Providers
description: Overview of plugin providers, availability, health, and event data providers
---

# Providers

Providers are classes that supply data or diagnostics to the platform. They are auto-discovered via decorators, just like event handlers.

## Provider Types

| Type             | Decorator               | Purpose                                                   | Guide                                    |
| ---------------- | ----------------------- | --------------------------------------------------------- | ---------------------------------------- |
| **Availability** | `@PluginDataProvider`   | Supply external busy slots to the booking engine          | [Availability Providers](./availability) |
| **Health**       | `@PluginHealthProvider` | Expose health checks for monitoring external dependencies | [Health Providers](./health)             |

## How Providers Work

All provider types follow this lifecycle pattern:

1. **Discovery**: The SDK scans your module for provider decorators at startup
2. **Lifecycle check**: Before invoking, the SDK verifies your plugin is in `ready` state
3. **Config resolution**: Effective config is resolved (org + calendar merge)
4. **Context creation**: A `PluginContext` is created with the appropriate scope
5. **Invocation**: Your provider method is called with the context
6. **Error isolation**: If your provider throws, it is skipped and other providers still run

::: warning Health providers are different
Health providers skip steps 3–4. They receive no `PluginContext` and check general service availability without org/calendar scoping. See [Health Providers](./health) for details.
:::

::: tip Error isolation
Provider errors never cascade. If your availability provider fails, other plugins' availability providers still execute normally. The error is logged for debugging.
:::

## Registering a Provider

Providers follow the same pattern as event handlers:

1. Decorate your class with the appropriate decorator
2. Implement the matching interface
3. Add the class to your plugin module's `providers` array

```typescript{5-6}
@Module({
  providers: [
    MyPlugin,
    MyEventHandler,
    MyAvailabilityProvider,
    MyHealthProvider,
  ],
})
export class MyPluginModule {}
```

The SDK auto-infers `capabilities` and `providedData` from your decorators. No need to declare them in the manifest.
