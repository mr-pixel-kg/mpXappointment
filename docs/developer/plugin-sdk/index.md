---
title: Plugin SDK
description: Build custom integrations for the mpXappointment booking platform
---

# Plugin SDK

The Plugin SDK lets you extend the booking platform with custom integrations. Plugins can react to appointment events, provide calendar availability data, expose health checks, and offer user-configurable settings, all through a decorator-driven NestJS architecture.

## Getting Started

| Page                            | Description                                        |
| ------------------------------- | -------------------------------------------------- |
| [Quick Start](./quick-start)    | Build a working plugin in 10 minutes               |
| [Architecture](./architecture/) | System overview, lifecycle, and data flow diagrams |

## Guide

| Page                                     | Description                                                      |
| ---------------------------------------- | ---------------------------------------------------------------- |
| [Plugin Class](./guide/plugin-class)     | BasePlugin, decorators, lifecycle hooks, and module registration |
| [Manifest](./guide/manifest)             | Plugin metadata, scopes, and config schema definition            |
| [Event Handlers](./guide/event-handlers) | Reacting to appointment events                                   |
| [Plugin Context](./guide/plugin-context) | Config resolution, data storage, and translations                |
| [Config Schema](./guide/config-schema)   | Field types, visibility rules, dynamic options, templates        |
| [i18n](./guide/i18n)                     | Internationalize manifest text, config labels, and messages      |
| [Plugin Icon](./guide/plugin-icon)       | Add an icon for display in the admin UI                          |

## Providers

| Page                                     | Description                                      |
| ---------------------------------------- | ------------------------------------------------ |
| [Overview](./providers/)                 | What providers are and how they work             |
| [Availability](./providers/availability) | Supply external busy slots to the booking engine |
| [Health](./providers/health)             | Expose health check endpoints for monitoring     |

## Reference

| Page                          | Description                                     |
| ----------------------------- | ----------------------------------------------- |
| [API Reference](./reference/) | Enums, decorators, interfaces, and import paths |
