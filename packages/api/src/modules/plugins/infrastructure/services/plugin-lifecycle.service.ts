import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';

import type { PluginContextFactory } from './plugin-context.factory';
import type { PluginRegistryService } from './plugin-registry.service';
import type { PluginIdEnum } from '../../constants/plugin.constants';

export enum PluginLifecyclePhase {
  DISCOVERED = 'discovered',
  LOADING = 'loading',
  LOADED = 'loaded',
  READY = 'ready',
  UNLOADING = 'unloading',
  UNLOADED = 'unloaded',
  ERROR = 'error',
}

@Injectable()
export class PluginLifecycleService implements OnModuleDestroy {
  private readonly logger = new Logger(PluginLifecycleService.name);
  private readonly states = new Map<string, PluginLifecyclePhase>();

  private pluginRegistry!: PluginRegistryService;
  private pluginContextFactory!: PluginContextFactory;

  setDependencies(registry: PluginRegistryService, contextFactory: PluginContextFactory): void {
    this.pluginRegistry = registry;
    this.pluginContextFactory = contextFactory;
  }

  async loadAll(): Promise<void> {
    const plugins = this.pluginRegistry.getAllPlugins();
    for (const plugin of plugins) {
      this.states.set(plugin.manifest.id, PluginLifecyclePhase.LOADING);
      try {
        if (plugin.instance.onLoad) {
          const ctx = this.pluginContextFactory.create({
            pluginId: plugin.manifest.id as PluginIdEnum,
            organizationId: '',
            config: {},
          });
          await plugin.instance.onLoad(ctx);
        }
        this.states.set(plugin.manifest.id, PluginLifecyclePhase.READY);
        this.logger.log(`Plugin ${plugin.manifest.id} loaded and ready`);
      } catch (error) {
        this.states.set(plugin.manifest.id, PluginLifecyclePhase.ERROR);
        this.logger.error(`Plugin ${plugin.manifest.id} failed to load`, error);
      }
    }
  }

  async onModuleDestroy(): Promise<void> {
    if (!this.pluginRegistry) return;

    const plugins = this.pluginRegistry.getAllPlugins().reverse();
    for (const plugin of plugins) {
      const state = this.states.get(plugin.manifest.id);
      if (state !== PluginLifecyclePhase.READY) continue;
      this.states.set(plugin.manifest.id, PluginLifecyclePhase.UNLOADING);
      try {
        if (plugin.instance.onUnload) {
          const ctx = this.pluginContextFactory.create({
            pluginId: plugin.manifest.id as PluginIdEnum,
            organizationId: '',
            config: {},
          });
          await plugin.instance.onUnload(ctx);
        }
        this.states.set(plugin.manifest.id, PluginLifecyclePhase.UNLOADED);
        this.logger.log(`Plugin ${plugin.manifest.id} unloaded`);
      } catch (error) {
        this.logger.error(`Plugin ${plugin.manifest.id} failed to unload`, error);
      }
    }
  }

  isReady(pluginId: string): boolean {
    return this.states.get(pluginId) === PluginLifecyclePhase.READY;
  }

  getState(pluginId: string): PluginLifecyclePhase | undefined {
    return this.states.get(pluginId);
  }
}
