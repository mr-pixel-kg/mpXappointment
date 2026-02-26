---
title: Plugin Icon
description: Add an icon to your plugin for display in the admin UI
---

# Plugin Icon

Each plugin can provide an icon that is displayed in the admin UI alongside the plugin name.

## Setup

Place `icon.svg` (preferred) or `icon.png` in your integration root directory:

```
integrations/my-plugin/icon.svg
```

The `PluginRegistryService` detects the icon file at startup and registers its path.

## Serving

The icon is served automatically at:

```
GET /plugins/{pluginId}/icon
```

The response is cached for 24 hours. The URL is included in manifest API responses as `iconUrl`.

## Guidelines

- Prefer SVG for scalability and smaller file size
- PNG is supported as a fallback
- Keep icons simple and recognizable at small sizes
- Only one icon file per plugin (SVG takes priority if both exist)
