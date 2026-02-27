---
title: Lifecycle
description: Plugin startup, status transitions, and shutdown
---

# Lifecycle

Plugins go through a defined lifecycle: discovery at startup, loading via `onLoad()`, active runtime in `READY` state, and graceful shutdown via `onUnload()`.

## Startup

At server startup, two infrastructure services initialize the plugin system in sequence:

```mermaid
flowchart LR
    accTitle: Plugin Initialization
    PRS(["PluginRegistryService"])
    PIS(["PluginInvokerService"])
    PP["Your Plugin Class"]

    PRS -->|"1. scan decorators, create manifests, load i18n"| PIS
    PIS -->|"2. call onLoad()"| PP
    PP -->|"3. READY"| PIS
```

**Step by step:**

1. **Discovery**: `PluginRegistryService.onModuleInit()` scans all NestJS providers for `@Plugin`, `@PluginEventHandler`, `@PluginDataProvider`, and `@PluginHealthProvider` decorators. It creates manifests, loads translations and icons, and validates that all decorator references point to valid plugins.
2. **Loading**: `PluginInvokerService.onModuleInit()` calls `onLoad()` on each discovered plugin, transitioning it from `LOADING` to `READY` (or `ERROR` on failure).
3. **Listening**: `PluginInvokerService` registers `EventEmitter2` listeners for all `PluginEventType` values so events are dispatched to handlers at runtime.

## Status

Each plugin tracks its status via the `PluginStatus` enum:

```mermaid
stateDiagram-v2
    accTitle: Plugin Status Lifecycle
    [*] --> LOADING : PluginRegistryService discovers plugin

    state "onLoad() result" as choice
    LOADING --> choice
    choice --> READY : success
    choice --> ERROR : throws

    note right of READY
        Plugin can handle
        events and queries
    end note

    note right of ERROR
        Plugin is skipped
        at runtime
    end note

    READY --> [*] : server shutdown (onUnload)
```

| Status    | Description                                                                     |
| --------- | ------------------------------------------------------------------------------- |
| `LOADING` | Initial state after discovery. `onLoad()` is being executed                     |
| `READY`   | Plugin is active and can handle events, availability queries, and health checks |
| `ERROR`   | `onLoad()` failed. Plugin is skipped for all runtime invocations                |

Only plugins in the `READY` state receive events or availability queries.

## Shutdown

During server shutdown, `PluginInvokerService.onModuleDestroy()` calls `onUnload()` on each ready plugin in **reverse registration order**. This allows plugins to clean up resources (close connections, flush buffers, etc.).

::: info
Shutdown is a behavioral phase, not a tracked status value. The `PluginStatus` enum does not include a `SHUTTING_DOWN` state.
:::
