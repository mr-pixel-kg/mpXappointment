---
title: Quick Start
description: Build a working plugin in 10 minutes with this step-by-step guide
---

# Quick Start

This guide walks you through creating a minimal plugin that sends a log message when an appointment is created.

## 1. Add your plugin ID

Add a new entry to `PluginIdEnum` in `constants/plugin.constants.ts`:

```typescript{3}
export enum PluginIdEnum {
  // ... existing plugins
  MY_PLUGIN = 'my-plugin',
}
```

## 2. Scaffold the directory

Create the following structure under `src/modules/plugins/integrations/`:

<LiteTree>
integrations/my-plugin/
    my-plugin.plugin.ts
    my-plugin.manifest.ts
    my-plugin.module.ts
    handlers/
        my-plugin-appointment.handler.ts
    i18n/
        en.json
    types/
        my-plugin.types.ts
</LiteTree>

## 3. Define translations

Create `i18n/en.json`:

```json
{
  "manifest": {
    "name": "My Plugin",
    "description": "A minimal example plugin"
  },
  "config": {
    "apiKey": {
      "label": "API Key",
      "description": "Your external service API key"
    }
  }
}
```

## 4. Define config types

Create `types/my-plugin.types.ts`:

```typescript
export interface MyPluginConfig {
  apiKey?: string;
}
```

## 5. Create the manifest

Create `my-plugin.manifest.ts`:

```typescript
import { PluginScope } from '../../constants/plugin.constants';
import type { PluginManifest } from '../../infrastructure/interfaces/plugin.interface';
import type { TranslateFunction } from '../../infrastructure/base-plugin';

export function createMyPluginManifest(t: TranslateFunction): Omit<PluginManifest, 'id'> {
  return {
    name: t('manifest.name'),
    version: '1.0.0',
    author: 'Your Name',
    description: t('manifest.description'),
    scopes: [PluginScope.ORGANIZATION],
    configSchema: {
      organization: {
        apiKey: {
          type: 'string',
          required: true,
          secret: true,
          label: t('config.apiKey.label'),
          description: t('config.apiKey.description'),
        },
      },
    },
  };
}
```

## 6. Create the plugin class

Create `my-plugin.plugin.ts`:

```typescript{9-10}
import { Injectable } from '@nestjs/common';

import { PluginIdEnum } from '../../constants/plugin.constants';
import { Plugin } from '../../infrastructure/decorators/plugin.decorator';
import { BasePlugin, type TranslateFunction } from '../../infrastructure/base-plugin';
import type { PluginManifest } from '../../infrastructure/interfaces/plugin.interface';
import { createMyPluginManifest } from './my-plugin.manifest';

@Injectable()
@Plugin(PluginIdEnum.MY_PLUGIN)
export class MyPlugin extends BasePlugin {
  protected defineManifest(t: TranslateFunction): Omit<PluginManifest, 'id'> {
    return createMyPluginManifest(t);
  }
}
```

::: tip Key points

- `@Injectable()`: required for NestJS DI
- `@Plugin(PluginIdEnum.MY_PLUGIN)`: registers this as a plugin with that ID
- `defineManifest(t)`: returns everything except `id` (which is added automatically)
  :::

## 7. Create an event handler

Create `handlers/my-plugin-appointment.handler.ts`:

```typescript{14-18}
import { Injectable } from '@nestjs/common';

import { PluginEventType, PluginIdEnum } from '../../../constants/plugin.constants';
import { PluginEventHandler } from '../../../infrastructure/decorators/event-handler.decorator';
import type {
  AppointmentEventData,
  EventHandlerResult,
  IPluginEventHandler,
  PluginEventPayload,
} from '../../../infrastructure/interfaces/event-handler.interface';
import type { PluginContext } from '../../../infrastructure/interfaces/plugin-context.interface';
import type { MyPluginConfig } from '../types/my-plugin.types';

@Injectable()
@PluginEventHandler({
  pluginId: PluginIdEnum.MY_PLUGIN,
  events: [PluginEventType.APPOINTMENT_CREATED],
})
export class MyPluginAppointmentHandler
  implements IPluginEventHandler<AppointmentEventData, MyPluginConfig>
{
  async handle(
    event: PluginEventPayload<AppointmentEventData>,
    ctx: PluginContext<MyPluginConfig>,
  ): Promise<EventHandlerResult> {
    ctx.logger.log(`Appointment created: ${event.data.appointment.id}`);
    return { success: true };
  }
}
```

## 8. Wire the NestJS module

Create `my-plugin.module.ts`:

```typescript
import { Module } from '@nestjs/common';

import { MyPlugin } from './my-plugin.plugin';
import { MyPluginAppointmentHandler } from './handlers/my-plugin-appointment.handler';

@Module({
  providers: [MyPlugin, MyPluginAppointmentHandler],
})
export class MyPluginModule {}
```

::: info
The module only lists your own providers. Infrastructure services (registry, config, lifecycle) are provided globally by `PluginCoreModule`.
:::

## 9. Import into PluginsModule

Add your module to the imports array in `plugins.module.ts`:

```typescript{7}
import { MyPluginModule } from './integrations/my-plugin/my-plugin.module';

@Module({
  imports: [
    PluginCoreModule,
    // ... existing plugins
    MyPluginModule,
  ],
  // ...
})
export class PluginsModule implements OnModuleInit { /* ... */ }
```

::: info How it all connects
When the server starts, the SDK discovers your `@Plugin` class and `@PluginEventHandler` handler via decorator metadata. When someone books an appointment, the application emits an `appointment.created` event. The SDK resolves your plugin's effective config (merging org + calendar settings), creates a `PluginContext`, and calls your handler's `handle()` method with the event payload and context.
:::

## 10. Verify

Start the server. You should see these log lines:

::: details Expected log output

```
[PluginRegistryService]  Registered plugin: My Plugin (my-plugin) v1.0.0 [i18n]
[PluginRegistryService]  Plugin discovery complete: N plugin(s), validated.
[PluginInvokerService]   Plugin my-plugin loaded and ready
[PluginInvokerService]   Event listeners ready. Handlers registered for 1 event type(s).
```

:::

## Next steps

- [Add an icon](./guide/plugin-icon): place `icon.svg` or `icon.png` in your integration directory
- [Handle more events](./guide/event-handlers): confirmed, cancelled, updated
- [Provide availability data](./providers/availability): integrate external calendars
- [Add calendar-level config](./guide/config-schema): per-calendar overrides with inheritance
