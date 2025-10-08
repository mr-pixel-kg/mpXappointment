import { Module, Global, DynamicModule, Type, Inject } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScheduleModule } from '@nestjs/schedule';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { ConfigModule } from '@nestjs/config';

import { PluginActivationEntity } from './core/entities/plugin-activation.entity';
import { PluginStorageEntity } from './core/entities/plugin-storage.entity';

import { PluginManagerService } from './core/services/plugin-manager.service';
import { PluginStorageService } from './core/services/plugin-storage.service';
import { PluginConfigService } from './core/services/plugin-config.service';
import { PluginRegistryService } from './core/services/plugin-registry.service';
import { PluginActivationService } from './core/services/plugin-activation.service';
import { PluginValidationService } from './core/services/plugin-validation.service';

import { PluginController } from './core/controllers/plugin.controller';

import { Plugin } from './core/interfaces/plugin.interface';

export interface PluginModuleOptions {
  plugins?: Type<Plugin>[];

  storageCleanupInterval?: number;
}

@Global()
@Module({})
export class PluginModule {
  static forRoot(options: PluginModuleOptions = {}): DynamicModule {
    const { plugins = [] } = options;

    const providers = [
      PluginManagerService,
      PluginStorageService,
      PluginConfigService,
      PluginRegistryService,
      PluginActivationService,
      PluginValidationService,
      ...plugins,
      {
        provide: 'PLUGIN_OPTIONS',
        useValue: options,
      },
    ];

    const controllers = [PluginController];

    return {
      module: PluginModule,
      imports: [
        TypeOrmModule.forFeature([PluginActivationEntity, PluginStorageEntity]),

        ScheduleModule.forRoot(),

        EventEmitterModule.forRoot({
          wildcard: true,
          delimiter: '.',
          maxListeners: 100,
          verboseMemoryLeak: true,
        }),

        ConfigModule,
      ],
      providers,
      controllers,
      exports: [
        PluginManagerService,
        PluginStorageService,
        PluginConfigService,
        PluginRegistryService,
        PluginActivationService,
        PluginValidationService,
      ],
    };
  }

  constructor(
    private readonly registryService: PluginRegistryService,
    @Inject('PLUGIN_OPTIONS')
    private readonly options: PluginModuleOptions,
  ) {
    if (this.options.plugins && this.options.plugins.length > 0) {
      this.registryService.registerPlugins(this.options.plugins);
    }
  }
}
