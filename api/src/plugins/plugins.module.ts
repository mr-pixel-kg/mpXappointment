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
import { PluginSyncLog } from './entities/plugin-sync-log.entity';
import { PluginConfigController } from './controllers/plugin-config.controller';
import { CalendarPluginConfigController } from './controllers/calendar-plugin-config.controller';
import { PluginFactory } from './services/plugin-factory.service';
import { PluginRegistry } from './services/plugin-registry.service';
import { PluginManager } from './services/plugin-manager.service';
import { PluginConfigService } from './services/plugin-config.service';
import { CalendarPluginConfigService } from './services/calendar-plugin-config.service';
import { PluginHealthService } from './services/plugin-health.service';
import { ConfigManager } from './services/config-manager.service';
import { AuthModule } from '@/modules/auth/auth.module';
import { OrganizationsModule } from '@/modules/organizations/organizations.module';
import { CalendarsModule } from '@/modules/calendars/calendars.module';
import { AppointmentsModule } from '@/modules/appointments/appointments.module';
import { KerioExchangePlugin } from './implementations/kerio-exchange/kerio-exchange.plugin';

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
    forwardRef(() => AppointmentsModule),
  ],
  controllers: [PluginConfigController, CalendarPluginConfigController],
  providers: [
    PluginRegistry,
    ConfigManager,
    PluginFactory,
    PluginManager,

    PluginConfigService,
    CalendarPluginConfigService,
    PluginHealthService,
  ],
  exports: [
    PluginManager,
    PluginConfigService,
    CalendarPluginConfigService,
    PluginFactory,
    ConfigManager,
  ],
})
export class PluginsModule implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PluginsModule.name);

  constructor(
    private readonly pluginManager: PluginManager,
    private readonly pluginRegistry: PluginRegistry,
  ) {}

  onModuleInit() {
    this.registerBuiltInPlugins();
  }

  private registerBuiltInPlugins(): void {
    try {
      this.pluginRegistry.register('kerio-exchange', KerioExchangePlugin);
    } catch (error) {
      this.logger.error('Failed to register built-in plugins', error.stack);
      throw error;
    }
  }

  async onModuleDestroy() {
    await this.pluginManager.cleanup();
  }
}
