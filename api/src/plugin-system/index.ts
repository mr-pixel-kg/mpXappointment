export { PluginModule, PluginModuleOptions } from './plugin.module';

export {
  Plugin,
  PluginContext,
  PluginMetadata,
  PluginConfigSchema,
  PluginHierarchicalConfigSchema,
  ConfigInheritanceStrategy,
  PluginStorage,
  PluginLogger,
  PluginEventBus,
  RegisteredPlugin,
  PluginLifecycle,
  PluginScope,
  PluginEventType,
  PluginCapabilities,
  PluginCategory,
} from './core/interfaces/plugin.interface';

export {
  PluginDecorator,
  OnPluginEvent,
  Scheduled,
} from './core/interfaces/plugin.interface';

export { PluginManagerService } from './core/services/plugin-manager.service';
export { PluginRegistryService } from './core/services/plugin-registry.service';
export { PluginActivationService } from './core/services/plugin-activation.service';
export { PluginStorageService } from './core/services/plugin-storage.service';
export {
  PluginConfigService,
  ResolvedConfig,
} from './core/services/plugin-config.service';
export { PluginValidationService } from './core/services/plugin-validation.service';

export { PluginActivationEntity } from './core/entities/plugin-activation.entity';
export { PluginStorageEntity } from './core/entities/plugin-storage.entity';

export {
  ActivatePluginDto,
  UpdatePluginConfigDto,
} from './core/dto/activate-plugin.dto';

export { PluginController } from './core/controllers/plugin.controller';
