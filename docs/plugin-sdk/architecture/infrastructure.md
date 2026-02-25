---
title: Infrastructure Services
description: The plugin infrastructure services and their dependencies
---

# Infrastructure Services

The plugin system consists of 7 infrastructure services and 1 port interface.

| Service                     | Role                                                                                                                                      | Depends on                                                                          |
|-----------------------------|-------------------------------------------------------------------------------------------------------------------------------------------|-------------------------------------------------------------------------------------|
| `PluginInvokerService`      | Central orchestrator that calls lifecycle hooks, dispatches events, invokes data providers, runs health checks, and logs to audit trail   | PluginRegistryService, PluginConfigService, PluginContextFactory, PluginDataService |
| `PluginRegistryService`     | Discovers plugins via decorators at startup, stores registrations, caches manifests, loads translations/icons, queries handlers/providers | PluginI18nService                                                                   |
| `PluginConfigService`       | Resolves effective config by merging org + calendar layers with `inheritsFrom` fallback; checks provisioning                              | PluginRegistryService, PluginQuotaPort                                              |
| `PluginContextFactory`      | Creates `PluginContext` objects with scoped data accessors, logger, and i18n                                                              | PluginDataService, PluginInternalDataService, PluginI18nService                     |
| `PluginDataService`         | CRUD for appointment-scoped key-value data (`plugin_data` table)                                                                          | —                                                                                   |
| `PluginInternalDataService` | CRUD for plugin internal state on `OrganizationPluginConfig.internalData` or `CalendarPluginConfig.internalData`                          | —                                                                                   |
| `PluginI18nService`         | Manages per-plugin translation files, provides `PluginTranslator` instances                                                               | —                                                                                   |
| `PluginQuotaPort`           | Abstract port for provisioning checks, implemented by `OrganizationQuotaService` outside the plugin module                                | —                                                                                   |

### Service Layers

Services fall into three dependency tiers:

| Tier            | Services                                                                                 | Role                                                                                             |
|-----------------|------------------------------------------------------------------------------------------|--------------------------------------------------------------------------------------------------|
| **Entry point** | `PluginInvokerService`                                                                   | The only service called by the application layer. Orchestrates all plugin interactions           |
| **Core**        | `PluginRegistryService`, `PluginConfigService`, `PluginContextFactory`                   | Discovery, config resolution, and context building                                               |
| **Support**     | `PluginDataService`, `PluginInternalDataService`, `PluginI18nService`, `PluginQuotaPort` | Leaf services with no plugin-internal dependencies: data storage, translations, and provisioning |
