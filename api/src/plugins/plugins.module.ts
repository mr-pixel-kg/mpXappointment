import {
  Module,
  OnModuleDestroy,
  forwardRef,
  OnModuleInit,
  Logger,
} from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PluginConfig } from './entities/plugin-config.entity';
import { CalendarPluginConfig } from './entities/calendar-plugin-config.entity';
import { PluginConfigController } from './controllers/plugin-config.controller';
import { CalendarPluginConfigController } from './controllers/calendar-plugin-config.controller';
import { PluginFactoryService } from './services/plugin-factory.service';
import { PluginRegistry } from './services/plugin-registry.service';
import { PluginManagerService } from './services/plugin-manager.service';
import { PluginConfigService } from './services/plugin-config.service';
import { CalendarPluginConfigService } from './services/calendar-plugin-config.service';
import { PluginHealthService } from './services/plugin-health.service';
import { AuthModule } from '@/modules/auth/auth.module';
import { OrganizationsModule } from '@/modules/organizations/organizations.module';
import { CalendarsModule } from '@/modules/calendars/calendars.module';

import { KerioExchangePlugin } from './implementations/kerio-exchange/kerio-exchange.plugin';
import { PluginSyncLog } from '@/plugins/entities/plugin-sync-log.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      PluginConfig,
      CalendarPluginConfig,
      PluginSyncLog,
    ]),
    AuthModule,
    OrganizationsModule,
    forwardRef(() => CalendarsModule),
  ],
  controllers: [PluginConfigController, CalendarPluginConfigController],
  providers: [
    PluginRegistry,
    PluginFactoryService,
    PluginManagerService,
    PluginConfigService,
    CalendarPluginConfigService,
    PluginHealthService,
  ],
  exports: [
    PluginManagerService,
    PluginConfigService,
    CalendarPluginConfigService,
    PluginFactoryService,
  ],
})
export class PluginsModule implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PluginsModule.name);

  constructor(
    private readonly pluginManager: PluginManagerService,
    private readonly pluginRegistry: PluginRegistry,
  ) {}

  onModuleInit() {
    this.registerBuiltInPlugins();
  }

  private registerBuiltInPlugins(): void {
    this.logger.log('Registering built-in plugins...');
    try {
      this.pluginRegistry.register('kerio-exchange', KerioExchangePlugin);
    } catch (error) {
      this.logger.error('❌ Failed to register built-in plugins', error.stack);
      throw error;
    }
  }

  async onModuleDestroy() {
    await this.pluginManager.cleanup();
  }
}
