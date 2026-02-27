---
title: Architecture Overview
description: High-level system overview of the plugin architecture
---

# Architecture Overview

The plugin system is organized into three layers:

```mermaid
flowchart LR
    accTitle: Plugin Architecture Layers
    subgraph Application["Application Layer"]
        direction TB
        AS(["Appointment Service"])
        ACS(["Availability Service"])
        API(["Plugin Config API"])
        HE(["Health Endpoint"])
        AS ~~~ ACS ~~~ API ~~~ HE
    end

    subgraph Infrastructure["Plugin Infrastructure"]
        direction TB
        subgraph Orchestration
            PIS(["PluginInvokerService"])
            PRS(["PluginRegistryService"])
        end

        subgraph ConfigContext["Config + Context"]
            PCS(["PluginConfigService"])
            PCF(["PluginContextFactory"])
            PQP(["PluginQuotaPort"])
            PI18N(["PluginI18nService"])
        end

        subgraph Storage
            PDS(["PluginDataService"])
            PIDS(["PluginInternalDataService"])
        end
    end

    subgraph Plugin["Your Plugin"]
        direction TB
        EH["Event Handlers"]
        DP["Data Providers"]
        HP["Health Providers"]
        EH ~~~ DP ~~~ HP
    end

    Application --> Infrastructure --> Plugin
```

| Layer                     | Description                                                                                                                                                          |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Application Layer**     | Core application services that trigger plugin interactions: emitting appointment events, querying availability, managing plugin configuration, and monitoring health |
| **Plugin Infrastructure** | Discovers plugins at startup, resolves config, builds scoped contexts, invokes plugin code, and persists data                                                        |
| **Your Plugin**           | Business logic implemented via decorated classes including event handlers, data providers, and health providers                                                      |

## Sections

| Page                                        | What you'll learn                                                   |
| ------------------------------------------- | ------------------------------------------------------------------- |
| [Lifecycle](./lifecycle)                    | How plugins are discovered, loaded, and shut down                   |
| [Runtime Flows](./runtime-flows)            | How events, availability queries, and health checks reach your code |
| [Config Resolution](./config-resolution)    | How config is merged and how plugins are installed                  |
| [Infrastructure Services](./infrastructure) | The 7 services, their roles, and how they depend on each other      |
| [Internals](./internals)                    | Discovery mechanism, file organization, and directory conventions   |
