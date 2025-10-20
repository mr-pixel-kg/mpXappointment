import {
  Module,
  Global,
  DynamicModule,
  Provider,
  Type,
  forwardRef,
} from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScheduleModule } from '@nestjs/schedule';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { ConfigModule } from '@nestjs/config';

import { PluginActivationEntity } from './core/entities/plugin-activation.entity';
import { PluginStorageEntity } from './core/entities/plugin-storage.entity';
import { PluginHealthCheck } from './core/entities/plugin-health-check.entity';
import { PluginRegistrationEntity } from '@/plugin-system/core/entities/plugin-registration.entity';

import { PluginManagerService } from './core/services/plugin-manager.service';
import { PluginStorageService } from './core/services/plugin-storage.service';
import { PluginConfigService } from './core/services/plugin-config.service';
import { PluginRegistryService } from './core/services/plugin-registry.service';
import { PluginActivationService } from './core/services/plugin-activation.service';
import { PluginValidationService } from './core/services/plugin-validation.service';

import { PluginController } from './core/controllers/plugin.controller';
import { Plugin } from './core/interfaces/plugin.interface';
import { AppointmentsModule } from '@/modules/appointments/appointments.module';
import { PluginQueryService } from '@/plugin-system/core/services/plugin-query.service';

export interface PluginModuleOptions {
  plugins?: Type<Plugin>[];
}

@Global()
@Module({})
export class PluginModule {
  static forRoot(options: PluginModuleOptions = {}): DynamicModule {
    const { plugins = [] } = options;

    const optionProvider: Provider = {
      provide: 'PLUGIN_OPTIONS',
      useValue: options,
    };

    const coreProviders: Provider[] = [
      PluginManagerService,
      PluginStorageService,
      PluginConfigService,
      PluginRegistryService,
      PluginActivationService,
      PluginValidationService,
      PluginQueryService,
    ];

    return {
      module: PluginModule,
      global: true,
      imports: [
        TypeOrmModule.forFeature([
          PluginActivationEntity,
          PluginStorageEntity,
          PluginRegistrationEntity,
          PluginHealthCheck,
        ]),
        ScheduleModule.forRoot(),
        EventEmitterModule.forRoot({
          wildcard: true,
          delimiter: '.',
          maxListeners: 100,
          verboseMemoryLeak: true,
        }),
        ConfigModule,
        forwardRef(() => AppointmentsModule),
      ],
      controllers: [PluginController],
      providers: [
        ...coreProviders,
        ...plugins,
        optionProvider,
        {
          provide: 'PLUGIN_INITIALIZER',
          useFactory: (
            registryService: PluginRegistryService,
            opts: PluginModuleOptions,
          ) => {
            if (opts.plugins?.length) {
              registryService.registerPlugins(opts.plugins);
            }
          },
          inject: [PluginRegistryService, 'PLUGIN_OPTIONS'],
        },
      ],
      exports: [...coreProviders],
    };
  }
}
