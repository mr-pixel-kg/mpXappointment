---
title: API Reference
description: Complete reference for enums, decorators, interfaces, and types available to plugin developers
---

# API Reference

This section provides the complete type reference for developing plugins. Each page covers a specific area of the plugin SDK.

| Page                             | Description                                                     |
| -------------------------------- | --------------------------------------------------------------- |
| [Enums](./enums)                 | Constants for plugin IDs, event types, scopes, and capabilities |
| [Decorators](./decorators)       | Class decorators to register plugins, handlers, and providers   |
| [Plugin & Manifest](./plugin)    | Base class, plugin interface, and manifest definition           |
| [Plugin Context](./context)      | Runtime context with config, data accessors, and i18n           |
| [Events](./events)               | Event handler interface and appointment event data types        |
| [Providers](./providers)         | Availability and health provider interfaces                     |
| [Config Schema](./config-schema) | Configuration field types, dynamic options, and OAuth           |

## Import Paths

All paths relative to `packages/api/src/modules/plugins/`.

| Symbol                          | Import Path                                           |
| ------------------------------- | ----------------------------------------------------- |
| `PluginIdEnum`                  | `constants/plugin.constants`                          |
| `PluginEventType`               | `constants/plugin.constants`                          |
| `PluginScope`                   | `constants/plugin.constants`                          |
| `PluginCapability`              | `constants/plugin.constants`                          |
| `DataProviderType`              | `constants/plugin.constants`                          |
| `PluginStatus`                  | `constants/plugin.constants`                          |
| `Plugin`                        | `infrastructure/decorators/plugin.decorator`          |
| `PluginEventHandler`            | `infrastructure/decorators/event-handler.decorator`   |
| `PluginDataProvider`            | `infrastructure/decorators/data-provider.decorator`   |
| `PluginHealthProvider`          | `infrastructure/decorators/health-provider.decorator` |
| `EventHandlerMetadata`          | `infrastructure/decorators/event-handler.decorator`   |
| `DataProviderMetadata`          | `infrastructure/decorators/data-provider.decorator`   |
| `HealthProviderMetadata`        | `infrastructure/decorators/health-provider.decorator` |
| `BasePlugin`                    | `infrastructure/base-plugin`                          |
| `TranslateFunction`             | `infrastructure/base-plugin`                          |
| `IPlugin`                       | `infrastructure/interfaces/plugin.interface`          |
| `PluginManifest`                | `infrastructure/interfaces/plugin.interface`          |
| `ConfigField`                   | `infrastructure/interfaces/plugin.interface`          |
| `ConfigFieldOption`             | `infrastructure/interfaces/plugin.interface`          |
| `DynamicOptionsConfig`          | `infrastructure/interfaces/plugin.interface`          |
| `TemplateVariable`              | `infrastructure/interfaces/plugin.interface`          |
| `OAuthFieldStatus`              | `infrastructure/interfaces/plugin.interface`          |
| `IDynamicOptionsProvider`       | `infrastructure/interfaces/plugin.interface`          |
| `IOAuthStatusProvider`          | `infrastructure/interfaces/plugin.interface`          |
| `IPluginEventHandler`           | `infrastructure/interfaces/event-handler.interface`   |
| `PluginEventPayload`            | `infrastructure/interfaces/event-handler.interface`   |
| `EventActor`                    | `infrastructure/interfaces/event-handler.interface`   |
| `EventData`                     | `infrastructure/interfaces/event-handler.interface`   |
| `EventHandlerResult`            | `infrastructure/interfaces/event-handler.interface`   |
| `AppointmentEventData`          | `infrastructure/interfaces/event-handler.interface`   |
| `AppointmentFormSubmission`     | `infrastructure/interfaces/event-handler.interface`   |
| `AppointmentCalendarForm`       | `infrastructure/interfaces/event-handler.interface`   |
| `AppointmentOrganization`       | `infrastructure/interfaces/event-handler.interface`   |
| `AppointmentUrls`               | `infrastructure/interfaces/event-handler.interface`   |
| `ICalendarAvailabilityProvider` | `infrastructure/interfaces/data-provider.interface`   |
| `BusySlot`                      | `infrastructure/interfaces/data-provider.interface`   |
| `IPluginHealthProvider`         | `infrastructure/interfaces/health-provider.interface` |
| `PluginHealthStatus`            | `infrastructure/interfaces/health-provider.interface` |
| `HealthCheckResult`             | `infrastructure/interfaces/health-provider.interface` |
| `PluginContext`                 | `infrastructure/interfaces/plugin-context.interface`  |
| `PluginDataAccessor`            | `infrastructure/interfaces/plugin-context.interface`  |
| `PluginInternalDataAccessor`    | `infrastructure/interfaces/plugin-context.interface`  |
| `PluginTranslator`              | `infrastructure/services/plugin-i18n.service`         |
| `PluginTranslateOptions`        | `infrastructure/services/plugin-i18n.service`         |
