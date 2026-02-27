---
title: Runtime Flows
description: How events, availability queries, and health checks reach your plugin code
---

# Runtime Flows

The plugin system has three runtime flows. Event handlers and data providers share the same config/context pipeline, but differ in what happens with the result. Health checks bypass config resolution entirely.

## Event Dispatch

When an appointment event occurs, `PluginInvokerService` resolves config, builds a context, and invokes all registered handlers:

```mermaid
sequenceDiagram
    accTitle: Event Dispatch Flow
    participant App as Application
    participant EE as EventEmitter
    participant PI as PluginInvokerService
    participant PCS as PluginConfigService
    participant PCF as PluginContextFactory
    participant H as Your Handler
    participant PDS as PluginDataService
    participant Audit as AuditService

    App ->> EE: emit(appointment.created, data)
    activate EE
    EE ->> PI: listener fires
    deactivate EE

    activate PI
    PI ->> PI: find handlers & check lifecycle

    PI ->> PCS: getEffectiveConfig(pluginId, orgId, calId)
    activate PCS
    PCS -->> PI: merged config
    deactivate PCS

    PI ->> PCF: create(pluginId, orgId, calId, config)
    activate PCF
    PCF -->> PI: PluginContext
    deactivate PCF

    note over PI, H: Your code runs here
    PI ->> H: handle(event, context)
    activate H
    H -->> PI: EventHandlerResult
    deactivate H

    opt externalId returned
        PI ->> PDS: set(pluginId, appointmentId, externalId)
    end

    PI ->> Audit: log result
    deactivate PI
```

**Key characteristic:** Event handlers are fire-and-forget. The result flows to data storage and audit logging, not back to the original caller.

## Data Provider Invocation

When the availability service needs external busy slots, `PluginInvokerService` follows the same config/context pipeline but returns results synchronously to the caller:

```mermaid
sequenceDiagram
    accTitle: Data Provider Flow
    participant AS as Availability Service
    participant PI as PluginInvokerService
    participant PCS as PluginConfigService
    participant PCF as PluginContextFactory
    participant DP as Your Data Provider

    AS ->> PI: getExternalBusySlots(orgId, calId, start, end)
    activate PI

    PI ->> PI: find providers & check lifecycle

    PI ->> PCS: getEffectiveConfig(pluginId, orgId, calId)
    activate PCS
    PCS -->> PI: merged config
    deactivate PCS

    PI ->> PCF: create(pluginId, orgId, calId, config)
    activate PCF
    PCF -->> PI: PluginContext
    deactivate PCF

    note over PI, DP: Your code runs here
    PI ->> DP: getBusySlots(context, start, end)
    activate DP
    DP -->> PI: BusySlot[]
    deactivate DP

    PI -->> AS: BusySlot[]
    deactivate PI
```

**Key characteristic:** Data providers are request-response. Busy slots flow _back_ to the availability service that requested them.

## Health Checks

Health checks bypass config resolution and context creation entirely. They check general service availability without any org/calendar scope.

```mermaid
sequenceDiagram
    accTitle: Health Check Flow
    participant HE as Health Endpoint
    participant PI as PluginInvokerService
    participant HP as Your Health Provider

    HE ->> PI: checkAllHealth()
    activate PI

    PI ->> PI: check plugin is READY

    PI ->> HP: checkHealth()
    activate HP
    HP -->> PI: PluginHealthStatus
    deactivate HP

    PI -->> HE: HealthCheckResult[]
    deactivate PI
```

**Key characteristic:** No config resolution, no context. Just a direct call with a timeout race. If `checkHealth()` exceeds the configured timeout, the check is reported as unhealthy.
