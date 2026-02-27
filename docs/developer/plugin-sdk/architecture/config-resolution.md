---
title: Config Resolution
description: How plugin config is merged and how plugins are installed
---

# Config Resolution

Plugin configuration is resolved at runtime by merging multiple layers, and plugins must be provisioned before installation.

## Config Merging

Every time a handler or data provider is invoked, the `PluginConfigService` resolves the effective config by merging three runtime layers:

```mermaid
flowchart LR
    accTitle: Config Resolution Layers
    B["Organization Config"] --> C["Calendar Config Overlay"]
    C --> D{{"inheritsFrom Fallback"}}
    D --> E(["Effective Config"])
```

| Step | Source                      | Description                                                                          |
| ---- | --------------------------- | ------------------------------------------------------------------------------------ |
| 1    | **Organization config**     | Admin-configured values at the org level                                             |
| 2    | **Calendar config overlay** | Per-calendar overrides (only if the plugin has `CALENDAR` scope)                     |
| 3    | **inheritsFrom fallback**   | If a calendar field is undefined and has `inheritsFrom`, the org-level value is used |

::: tip Manifest defaults
The `default` values in your `configSchema` are used by the dashboard UI to pre-populate form fields when a plugin is first installed. Once the admin saves, those values become part of the stored organization or calendar config. They are **not** merged again at runtime.
:::

::: info Enabled check
In addition to these merge steps, `getEffectiveConfig()` only returns a result if the plugin is both **provisioned** (via `PluginQuotaPort`) and **enabled** (`isEnabled: true` on the stored config). If either check fails, the effective config is `null` and the plugin is silently skipped for that invocation.
:::

See [Config Schema](../guide/config-schema) for details on field types and `inheritsFrom`.

## Installation & Provisioning

Before a plugin can be installed, it must be **provisioned** (licensed/activated) for the organization. The `PluginQuotaPort` abstract class controls this:

```typescript
abstract class PluginQuotaPort {
  abstract isPluginProvisioned(organizationId: string, pluginId: string): Promise<boolean>;
  abstract getProvisionedPlugins(organizationId: string): Promise<{ pluginId: string }[]>;
}
```

| Method                    | When it's called                                                          |
| ------------------------- | ------------------------------------------------------------------------- |
| `isPluginProvisioned()`   | During plugin installation and at runtime config resolution               |
| `getProvisionedPlugins()` | By list endpoints to show which plugins are available for an organization |

### Installation Flow

When an admin installs a plugin via the REST API:

```mermaid
sequenceDiagram
    accTitle: Plugin Installation Flow
    participant Admin
    participant Ctrl as Controller
    participant QP as PluginQuotaPort
    participant Reg as PluginRegistryService
    participant DB as Database

    Admin ->> Ctrl: POST /plugins/:pluginId
    activate Ctrl

    Ctrl ->> QP: isPluginProvisioned(orgId, pluginId)
    QP -->> Ctrl: true/false

    alt Not provisioned
        Ctrl -->> Admin: 403 Forbidden
    end

    Ctrl ->> Reg: getManifest(pluginId)
    Reg -->> Ctrl: PluginManifest

    Ctrl ->> DB: Create OrganizationPluginConfig / CalendarPluginConfig

    Ctrl -->> Admin: Plugin config + manifest
    deactivate Ctrl
```
