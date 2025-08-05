import { Injectable } from '@nestjs/common';
import { Plugin } from '../interfaces/plugin.interface';

export type PluginConstructor = new () => Plugin;

@Injectable()
export class PluginRegistry {
  private readonly plugins = new Map<string, PluginConstructor>();

  register(name: string, pluginClass: PluginConstructor): void {
    this.plugins.set(name, pluginClass);
  }

  get(name: string): PluginConstructor | undefined {
    return this.plugins.get(name);
  }

  has(name: string): boolean {
    return this.plugins.has(name);
  }

  getRegisteredPlugins(): string[] {
    return Array.from(this.plugins.keys());
  }
}
