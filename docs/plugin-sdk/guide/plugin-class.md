---
title: Plugin Class
description: BasePlugin, decorators, lifecycle hooks, optional interfaces, and module registration
---

# The Plugin Class

Every plugin needs a class that extends `BasePlugin`. This is the entry point that defines the manifest, handles lifecycle hooks, and optionally provides dynamic options or OAuth status.

## BasePlugin

```typescript{7-8}
import { Injectable } from '@nestjs/common';
import { PluginIdEnum } from '../../constants/plugin.constants';
import { Plugin } from '../../infrastructure/decorators/plugin.decorator';
import { BasePlugin, type TranslateFunction } from '../../infrastructure/base-plugin';
import type { PluginManifest } from '../../infrastructure/interfaces/plugin.interface';

@Injectable()
@Plugin(PluginIdEnum.MY_PLUGIN)
export class MyPlugin extends BasePlugin {
  protected defineManifest(t: TranslateFunction): Omit<PluginManifest, 'id'> {
    return createMyPluginManifest(t);
  }

  onLoad(context: PluginContext): void {
    context.logger.log('Plugin loaded');
  }

  onUnload(context: PluginContext): void {
    context.logger.log('Plugin unloaded');
  }
}
```

### Class Hierarchy

```mermaid
classDiagram
    class IPlugin {
        <<interface>>
        +createManifest(lang?) PluginManifest
        +onLoad(context)
        +onUnload(context)
    }
    class BasePlugin {
        <<abstract>>
        #defineManifest(t)* PluginManifest
        +createManifest(lang?) PluginManifest
    }
    class IDynamicOptionsProvider {
        <<interface>>
        +getDynamicOptions(optionType, context) ConfigFieldOption[]
        +getSupportedOptionTypes() string[]
    }
    class IOAuthStatusProvider {
        <<interface>>
        +getOAuthStatus(context, provider) OAuthFieldStatus
    }
    class YourPlugin {
        #defineManifest(t) PluginManifest
    }

    IPlugin <|.. BasePlugin
    BasePlugin <|-- YourPlugin
    IDynamicOptionsProvider <|.. YourPlugin : optional
    IOAuthStatusProvider <|.. YourPlugin : optional
```

Your plugin class extends `BasePlugin` and must implement `defineManifest(t)`. The optional interfaces `IDynamicOptionsProvider` and `IOAuthStatusProvider` can be added when your plugin needs dynamic config options or OAuth connectivity.

### Required

| Element                   | Purpose                                                           |
|---------------------------|-------------------------------------------------------------------|
| `@Injectable()`           | Makes the class a NestJS provider                                 |
| `@Plugin(PluginIdEnum.X)` | Registers this class as a plugin with that ID                     |
| `defineManifest(t)`       | Returns the manifest (without `id`, which is added automatically) |

### Optional lifecycle hooks

| Hook            | When it runs                       | Use case                            |
|-----------------|------------------------------------|-------------------------------------|
| `onLoad(ctx)`   | After registration, during startup | Initialize connections, warm caches |
| `onUnload(ctx)` | During server shutdown             | Close connections, flush buffers    |

Both hooks receive a `PluginContext` and can be sync or async.

::: warning
The context passed to lifecycle hooks is org-scoped. It does not include `calendarId` or appointment-scoped `data`. The full context with calendar scoping is available at runtime when handlers are invoked.
:::

## The `@Plugin` Decorator

```typescript
@Plugin(PluginIdEnum.MY_PLUGIN)
```

This sets NestJS metadata that the `PluginRegistryService` reads at startup. The plugin ID must match an entry in `PluginIdEnum`.

## Optional Interfaces

### IDynamicOptionsProvider

Implement this to provide runtime-resolved options for `enum` config fields with `dynamicOptions`:

```typescript
export class MyPlugin extends BasePlugin implements IDynamicOptionsProvider {
  async getDynamicOptions(
    optionType: string,
    context: PluginContext,
  ): Promise<ConfigFieldOption[]> {
    if (optionType === 'calendars') {
      return [{ value: 'cal-1', label: 'Work Calendar' }];
    }
    return [];
  }

  getSupportedOptionTypes(): string[] {
    return ['calendars'];
  }
}
```

### IOAuthStatusProvider

Implement this if your plugin has `oauth` config fields:

```typescript
export class MyPlugin extends BasePlugin implements IOAuthStatusProvider {
  async getOAuthStatus(
    context: PluginContext,
    provider: string,
  ): Promise<OAuthFieldStatus> {
    return { connected: true, email: 'user@example.com' };
  }
}
```

## Module Registration

Your plugin module only needs to list its own providers:

```typescript
@Module({
  providers: [
    MyPlugin,                      // plugin class
    MyPluginAppointmentHandler,    // event handler
    MyPluginHealthProvider,        // health provider (optional)
    MyInternalService,             // your own services
  ],
})
export class MyPluginModule {}
```

::: warning
Infrastructure services (registry, config, context factory, i18n, etc.) are provided globally by `PluginCoreModule`. Do not import them.
:::
