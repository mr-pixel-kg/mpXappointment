---
title: Enums
description: Plugin SDK enum constants
---

# Enums

## PluginIdEnum

Each plugin registers a unique ID in this enum. Add your own entry when creating a new plugin (see [Quick Start](../quick-start)).

| Value                | String                 |
| -------------------- | ---------------------- |
| `MICROSOFT_CALENDAR` | `'microsoft-calendar'` |
| `DISCORD`            | `'discord'`            |

## PluginEventType

| Value                   | String                    |
| ----------------------- | ------------------------- |
| `APPOINTMENT_CREATED`   | `'appointment.created'`   |
| `APPOINTMENT_CONFIRMED` | `'appointment.confirmed'` |
| `APPOINTMENT_CANCELLED` | `'appointment.cancelled'` |
| `APPOINTMENT_UPDATED`   | `'appointment.updated'`   |

## PluginScope

| Value          | String           |
| -------------- | ---------------- |
| `ORGANIZATION` | `'organization'` |
| `CALENDAR`     | `'calendar'`     |

## PluginCapability

| Value             | Description                               |
| ----------------- | ----------------------------------------- |
| `EVENT_HANDLER`   | Plugin has event handlers                 |
| `DATA_PROVIDER`   | Plugin provides data (e.g., availability) |
| `HEALTH_PROVIDER` | Plugin exposes a health check             |

## PluginStatus

| Value     | String      |
| --------- | ----------- |
| `LOADING` | `'loading'` |
| `READY`   | `'ready'`   |
| `ERROR`   | `'error'`   |

## DataProviderType

| Value                   | Description                          |
| ----------------------- | ------------------------------------ |
| `CALENDAR_AVAILABILITY` | Provides busy slots for availability |
