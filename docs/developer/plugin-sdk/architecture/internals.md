---
title: Internals
description: Discovery mechanism, file organization, and directory conventions
---

# Internals

::: info
This page is for developers who want to understand how the SDK finds your plugin components under the hood.
:::

## Discovery Mechanism

At startup, `PluginRegistryService` uses NestJS `DiscoveryService` + `Reflector` to scan all providers for plugin decorators:

| Decorator                     | Metadata Key               | Registers as    |
| ----------------------------- | -------------------------- | --------------- |
| `@Plugin(id)`                 | `PLUGIN_METADATA`          | Plugin class    |
| `@PluginEventHandler(meta)`   | `EVENT_HANDLER_METADATA`   | Event handler   |
| `@PluginDataProvider(meta)`   | `DATA_PROVIDER_METADATA`   | Data provider   |
| `@PluginHealthProvider(meta)` | `HEALTH_PROVIDER_METADATA` | Health provider |

Capabilities (`EVENT_HANDLER`, `DATA_PROVIDER`, `HEALTH_PROVIDER`) are auto-inferred from which decorators your plugin uses. You don't need to list them in the manifest.

## File Organization

The SDK interfaces are organized by concern. All paths are relative to `packages/api/src/modules/plugins/infrastructure/interfaces/`:

| File                           | Contains                                                                                                                                              |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `plugin.interface.ts`          | `IPlugin`, `PluginManifest`, `EffectivePluginConfig`                                                                                                  |
| `plugin-context.interface.ts`  | `PluginContext`, `PluginDataAccessor`, `PluginInternalDataAccessor`                                                                                   |
| `event-handler.interface.ts`   | `IPluginEventHandler`, `PluginEventPayload`, `EventData`, `EventHandlerResult`, `EventActor`                                                          |
| `data-provider.interface.ts`   | `ICalendarAvailabilityProvider`, `BusySlot`                                                                                                           |
| `health-provider.interface.ts` | `IPluginHealthProvider`, `PluginHealthStatus`, `HealthCheckResult`                                                                                    |
| `config-schema.types.ts`       | `ConfigField`, `ConfigFieldOption`, `DynamicOptionsConfig`, `TemplateVariable`, `OAuthFieldStatus`, `IDynamicOptionsProvider`, `IOAuthStatusProvider` |
| `appointment-event.types.ts`   | `AppointmentEventData`, `AppointmentFormSubmission`, `AppointmentCalendarForm`, `AppointmentOrganization`, `AppointmentUrls`                          |

Config schema types and appointment event types are re-exported from their parent interface files, so all import paths in the [API Reference](../reference/) remain valid.

## Directory Conventions

Each plugin lives under `src/modules/plugins/integrations/<plugin-id>/`:

<LiteTree>
integrations/my-plugin/
    my-plugin.plugin.ts              // Plugin class with @Plugin decorator
    my-plugin.manifest.ts            // Manifest factory function
    my-plugin.module.ts              // NestJS module (just your providers)
    handlers/                        // Event handlers
        my-plugin-appointment.handler.ts
    providers/                       // Data/health providers
        my-plugin-availability.provider.ts
    services/                        // Internal services
        my-external.service.ts
    types/                           // Config and payload types
        my-plugin.types.ts
    i18n/                            // Translation files
        en.json
        de.json
    icon.svg                         // Plugin icon (SVG or PNG)
    __tests__/                       // Tests
</LiteTree>
