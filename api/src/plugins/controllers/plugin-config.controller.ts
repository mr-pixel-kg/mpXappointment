import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Logger,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
} from '@nestjs/swagger';
import { PluginConfigService } from '../services/plugin-config.service';
import { PluginFactory } from '../services/plugin-factory.service';
import { PluginManager } from '../services/plugin-manager.service';
import { CreatePluginConfigDto } from '../dto/create-plugin-config.dto';
import { UpdatePluginConfigDto } from '../dto/update-plugin-config.dto';
import { AuthGuard } from '@/modules/auth/guards/auth.guard';
import { OrganizationGuard } from '@/modules/organizations/guards/organization.guard';
import { CurrentOrganization } from '@/modules/organizations/decorators/current-organization.decorator';
import { Organization } from '@/modules/organizations/entities/organization.entity';
import { RequiredMembershipRole } from '@/modules/memberships/decorators/membership-role.decorator';
import { MembershipRole } from '@/modules/memberships/enums/membership-role.enum';
import { PluginHealthService } from '@/plugins/services/plugin-health.service';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PluginSyncLog } from '../entities/plugin-sync-log.entity';

@ApiTags('Plugin Configuration')
@ApiBearerAuth('token')
@Controller('organizations/:organizationId/plugins')
@ApiParam({
  name: 'organizationId',
  type: 'string',
  format: 'uuid',
  description: 'Organization UUID',
  required: true,
})
@UseGuards(AuthGuard, OrganizationGuard)
export class PluginConfigController {
  private readonly logger = new Logger(PluginConfigController.name);

  constructor(
    private readonly pluginConfigService: PluginConfigService,
    private readonly pluginFactory: PluginFactory,
    private readonly pluginManager: PluginManager,
    private readonly healthService: PluginHealthService,
    @InjectRepository(PluginSyncLog)
    private readonly syncLogRepo: Repository<PluginSyncLog>,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Get all plugin configurations for organization' })
  @RequiredMembershipRole(MembershipRole.ADMIN)
  @ApiResponse({
    status: 200,
    description: 'Plugin configurations retrieved successfully',
  })
  async getPluginConfigs(@CurrentOrganization() org: Organization) {
    return await this.pluginConfigService.findByOrganization(org.id);
  }

  @Get('available')
  @ApiOperation({ summary: 'Get list of available plugins' })
  @RequiredMembershipRole(MembershipRole.ADMIN)
  @ApiResponse({
    status: 200,
    description: 'Available plugins retrieved successfully',
  })
  getAvailablePlugins() {
    const pluginNames = this.pluginFactory.getAvailablePlugins();
    const plugins: Array<{
      name: string;
      version: string;
      supportedFeatures: string[];
      organizationSchema?: any;
    }> = [];

    for (const name of pluginNames) {
      const info = this.pluginFactory.getPluginInfo(name);
      if (info) {
        const plugin = this.pluginFactory.getPlugin(name);
        const organizationSchema =
          plugin?.getOrganizationConfigurationSchema?.();
        plugins.push({
          ...info,
          organizationSchema,
        });
      }
    }

    return plugins;
  }

  @Get(':pluginName/schema/organization')
  @ApiOperation({ summary: 'Get organization configuration schema for plugin' })
  @RequiredMembershipRole(MembershipRole.ADMIN)
  @ApiResponse({
    status: 200,
    description:
      'Plugin organization configuration schema retrieved successfully',
  })
  @ApiResponse({ status: 404, description: 'Plugin not found' })
  getOrganizationConfigurationSchema(@Param('pluginName') pluginName: string) {
    const plugin = this.pluginFactory.getPlugin(pluginName);

    if (!plugin) {
      throw new NotFoundException(`Plugin '${pluginName}' not found`);
    }

    return plugin.getOrganizationConfigurationSchema?.();
  }

  @Get(':pluginName/schema/calendar')
  @ApiOperation({ summary: 'Get calendar configuration schema for plugin' })
  @RequiredMembershipRole(MembershipRole.ADMIN)
  @ApiResponse({
    status: 200,
    description: 'Plugin calendar configuration schema retrieved successfully',
  })
  @ApiResponse({ status: 404, description: 'Plugin not found' })
  getCalendarConfigurationSchema(@Param('pluginName') pluginName: string) {
    const plugin = this.pluginFactory.getPlugin(pluginName);

    if (!plugin) {
      throw new NotFoundException(`Plugin '${pluginName}' not found`);
    }

    return plugin.getCalendarConfigurationSchema?.();
  }

  @Get(':pluginName')
  @ApiOperation({ summary: 'Get specific plugin configuration' })
  @RequiredMembershipRole(MembershipRole.ADMIN)
  @ApiResponse({
    status: 200,
    description: 'Plugin configuration retrieved successfully',
  })
  @ApiResponse({ status: 404, description: 'Plugin configuration not found' })
  async getPluginConfig(
    @CurrentOrganization() org: Organization,
    @Param('pluginName') pluginName: string,
  ) {
    const config = await this.pluginConfigService.findByOrganizationAndPlugin(
      org.id,
      pluginName,
    );

    if (!config) {
      throw new NotFoundException(
        `Plugin configuration for '${pluginName}' not found`,
      );
    }

    return config;
  }

  @Post()
  @ApiOperation({ summary: 'Create new plugin configuration' })
  @RequiredMembershipRole(MembershipRole.ADMIN)
  @ApiResponse({
    status: 201,
    description: 'Plugin configuration created successfully',
  })
  @ApiResponse({ status: 400, description: 'Invalid configuration data' })
  async createPluginConfig(
    @CurrentOrganization() org: Organization,
    @Body() createDto: CreatePluginConfigDto,
  ) {
    try {
      const availablePlugins = this.pluginFactory.getAvailablePlugins();
      if (!availablePlugins.includes(createDto.pluginName)) {
        throw new BadRequestException(
          `Plugin '${createDto.pluginName}' is not available`,
        );
      }

      const testResult = await this.pluginFactory.testPluginConnection(
        createDto.pluginName,
        {
          organizationId: org.id,
          credentials: createDto.credentials,
          settings: createDto.settings || {},
        },
      );

      if (!testResult) {
        throw new BadRequestException('Plugin configuration test failed');
      }

      return await this.pluginConfigService.create({
        ...createDto,
        organizationId: org.id,
      });
    } catch (error) {
      this.logger.error(`Failed to create plugin config: ${error.message}`);
      throw error;
    }
  }

  @Put(':pluginName')
  @ApiOperation({ summary: 'Update plugin configuration' })
  @RequiredMembershipRole(MembershipRole.ADMIN)
  @ApiResponse({
    status: 200,
    description: 'Plugin configuration updated successfully',
  })
  @ApiResponse({ status: 404, description: 'Plugin configuration not found' })
  async updatePluginConfig(
    @CurrentOrganization() org: Organization,
    @Param('pluginName') pluginName: string,
    @Body() updateDto: UpdatePluginConfigDto,
  ) {
    const existingConfig =
      await this.pluginConfigService.findByOrganizationAndPlugin(
        org.id,
        pluginName,
      );

    if (!existingConfig) {
      throw new NotFoundException(
        `Plugin configuration for '${pluginName}' not found`,
      );
    }

    if (updateDto.credentials || updateDto.settings) {
      const testConfig = {
        organizationId: org.id,
        credentials: updateDto.credentials || existingConfig.credentials,
        settings: updateDto.settings || existingConfig.settings,
      };

      const testResult = await this.pluginFactory.testPluginConnection(
        pluginName,
        testConfig,
      );

      if (!testResult) {
        throw new BadRequestException(
          'Updated plugin configuration test failed',
        );
      }
    }

    return await this.pluginConfigService.update(existingConfig.id, updateDto);
  }

  @Delete(':pluginName')
  @ApiOperation({ summary: 'Delete plugin configuration' })
  @RequiredMembershipRole(MembershipRole.ADMIN)
  @ApiResponse({
    status: 200,
    description: 'Plugin configuration deleted successfully',
  })
  @ApiResponse({ status: 404, description: 'Plugin configuration not found' })
  async deletePluginConfig(
    @CurrentOrganization() org: Organization,
    @Param('pluginName') pluginName: string,
  ) {
    const config = await this.pluginConfigService.findByOrganizationAndPlugin(
      org.id,
      pluginName,
    );

    if (!config) {
      throw new NotFoundException(
        `Plugin configuration for '${pluginName}' not found`,
      );
    }

    await this.pluginConfigService.delete(config.id);
    return { message: 'Plugin configuration deleted successfully' };
  }

  @Post(':pluginName/test')
  @ApiOperation({ summary: 'Test plugin connection' })
  @RequiredMembershipRole(MembershipRole.ADMIN)
  @ApiResponse({ status: 200, description: 'Connection test completed' })
  async testPluginConnection(
    @CurrentOrganization() org: Organization,
    @Param('pluginName') pluginName: string,
    @Body()
    testDto?: {
      credentials?: Record<string, any>;
      settings?: Record<string, any>;
    },
  ) {
    try {
      let config;

      if (testDto && testDto.credentials) {
        config = {
          organizationId: org.id,
          credentials: testDto.credentials,
          settings: testDto.settings || {},
        };
      } else {
        const existingConfig =
          await this.pluginConfigService.findByOrganizationAndPlugin(
            org.id,
            pluginName,
          );

        if (!existingConfig) {
          throw new NotFoundException(
            `Plugin configuration for '${pluginName}' not found`,
          );
        }

        config = {
          organizationId: org.id,
          credentials: existingConfig.credentials,
          settings: existingConfig.settings,
        };
      }

      const result = await this.pluginFactory.testPluginConnection(
        pluginName,
        config,
      );

      return {
        success: result,
        message: result ? 'Connection successful' : 'Connection failed',
        testedAt: new Date(),
      };
    } catch (error) {
      this.logger.error(`Plugin connection test failed: ${error.message}`);
      return {
        success: false,
        message: error.message,
        testedAt: new Date(),
      };
    }
  }

  @Get(':pluginName/health')
  @ApiOperation({ summary: 'Get plugin health status' })
  @RequiredMembershipRole(MembershipRole.ADMIN)
  @ApiResponse({ status: 200, description: 'Plugin health status retrieved' })
  async getPluginHealth(
    @CurrentOrganization() org: Organization,
    @Param('pluginName') pluginName: string,
  ) {
    const healthData = await this.pluginManager.getPluginHealth(org.id);
    const pluginHealth = healthData.find((h) => h.pluginName === pluginName);

    if (!pluginHealth) {
      throw new NotFoundException(
        `Health data for plugin '${pluginName}' not found`,
      );
    }

    return pluginHealth;
  }

  @Get('health/summary')
  @ApiOperation({ summary: 'Get overall plugin health and metrics summary' })
  @RequiredMembershipRole(MembershipRole.ADMIN)
  @ApiResponse({
    status: 200,
    description: 'Plugin health and metrics summary retrieved',
  })
  async getHealthSummary(@CurrentOrganization() org: Organization) {
    return await this.healthService.getHealthAndMetricsSummary(org.id);
  }

  @Get('health/detailed')
  @ApiOperation({ summary: 'Get detailed health status for all plugins' })
  @RequiredMembershipRole(MembershipRole.ADMIN)
  @ApiResponse({
    status: 200,
    description: 'Detailed plugin health status retrieved',
  })
  async getDetailedHealthStatus(@CurrentOrganization() org: Organization) {
    return await this.healthService.getDetailedHealthStatus(org.id);
  }

  @Get('metrics')
  @ApiOperation({ summary: 'Get metrics for all plugins' })
  @RequiredMembershipRole(MembershipRole.ADMIN)
  @ApiResponse({ status: 200, description: 'Plugin metrics retrieved' })
  async getAllMetrics(@CurrentOrganization() org: Organization) {
    return await this.healthService.getAllMetrics(org.id);
  }

  @Get(':pluginName/metrics')
  @ApiOperation({ summary: 'Get metrics for specific plugin' })
  @RequiredMembershipRole(MembershipRole.ADMIN)
  @ApiResponse({ status: 200, description: 'Plugin metrics retrieved' })
  @ApiResponse({ status: 404, description: 'Plugin metrics not found' })
  async getPluginMetrics(
    @CurrentOrganization() org: Organization,
    @Param('pluginName') pluginName: string,
  ) {
    const metrics = await this.healthService.getMetrics(org.id, pluginName);
    if (!metrics) {
      throw new NotFoundException(
        `Metrics for plugin '${pluginName}' not found`,
      );
    }
    return metrics;
  }

  @Post(':pluginName/enable')
  @RequiredMembershipRole(MembershipRole.ADMIN)
  @ApiOperation({ summary: 'Enable plugin' })
  @ApiResponse({ status: 200, description: 'Plugin enabled successfully' })
  async enablePlugin(
    @CurrentOrganization() org: Organization,
    @Param('pluginName') pluginName: string,
  ) {
    const config = await this.pluginConfigService.findByOrganizationAndPlugin(
      org.id,
      pluginName,
    );

    if (!config) {
      throw new NotFoundException(
        `Plugin configuration for '${pluginName}' not found`,
      );
    }

    await this.pluginConfigService.update(config.id, { enabled: true });
    return { message: 'Plugin enabled successfully' };
  }

  @Post(':pluginName/disable')
  @ApiOperation({ summary: 'Disable plugin' })
  @RequiredMembershipRole(MembershipRole.ADMIN)
  @ApiResponse({ status: 200, description: 'Plugin disabled successfully' })
  async disablePlugin(
    @CurrentOrganization() org: Organization,
    @Param('pluginName') pluginName: string,
  ) {
    const config = await this.pluginConfigService.findByOrganizationAndPlugin(
      org.id,
      pluginName,
    );

    if (!config) {
      throw new NotFoundException(
        `Plugin configuration for '${pluginName}' not found`,
      );
    }

    await this.pluginConfigService.update(config.id, { enabled: false });
    return { message: 'Plugin disabled successfully' };
  }

  @Get('logs/activity')
  @ApiOperation({ summary: 'Get plugin activity logs for organization' })
  @RequiredMembershipRole(MembershipRole.ADMIN)
  @ApiResponse({
    status: 200,
    description: 'Activity logs retrieved successfully',
  })
  async getActivityLogs(
    @CurrentOrganization() org: Organization,
    @Query('pluginName') pluginName?: string,
    @Query('operationType')
    operationType?: 'create' | 'update' | 'delete' | 'fetch',
    @Query('syncStatus')
    syncStatus?: 'success' | 'failure' | 'warning' | 'pending' | 'retrying',
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
  ) {
    const queryBuilder = this.syncLogRepo
      .createQueryBuilder('log')
      .leftJoinAndSelect('log.pluginConfig', 'config')
      .leftJoinAndSelect('log.organization', 'organization')
      .leftJoinAndSelect('log.appointment', 'appointment')
      .where('organization.id = :organizationId', { organizationId: org.id })
      .orderBy('log.createdAt', 'DESC');

    if (pluginName) {
      queryBuilder.andWhere('config.pluginName = :pluginName', { pluginName });
    }

    if (operationType) {
      queryBuilder.andWhere('log.operationType = :operationType', {
        operationType,
      });
    }

    if (syncStatus) {
      queryBuilder.andWhere('log.syncStatus = :syncStatus', { syncStatus });
    }

    const limitValue = Math.min(limit || 50, 100);
    const offsetValue = offset || 0;

    queryBuilder.limit(limitValue).offset(offsetValue);

    const [logs, total] = await Promise.all([
      queryBuilder.getMany(),
      queryBuilder.getCount(),
    ]);

    return {
      logs: logs.map((log) => ({
        id: log.id,
        pluginName: log.pluginConfig?.pluginName || 'Unknown',
        appointment: log.appointment
          ? {
              id: log.appointment.id,
              start: log.appointment.start,
              end: log.appointment.end,
              status: log.appointment.status,
            }
          : null,
        externalId: log.externalId,
        operationType: log.operationType,
        syncStatus: log.syncStatus,
        message: log.message,
        errors: log.errors,
        warnings: log.warnings,
        metadata: log.metadata,
        responseTimeMs: log.responseTimeMs,
        retryAttempt: log.retryAttempt,
        createdAt: log.createdAt,
      })),
      total,
      limit: limitValue,
      offset: offsetValue,
    };
  }

  @Get(':pluginName/logs/activity')
  @ApiOperation({ summary: 'Get activity logs for specific plugin' })
  @RequiredMembershipRole(MembershipRole.ADMIN)
  @ApiResponse({
    status: 200,
    description: 'Plugin activity logs retrieved successfully',
  })
  async getPluginActivityLogs(
    @CurrentOrganization() org: Organization,
    @Param('pluginName') pluginName: string,
    @Query('operationType')
    operationType?: 'create' | 'update' | 'delete' | 'fetch',
    @Query('syncStatus')
    syncStatus?: 'success' | 'failure' | 'warning' | 'pending' | 'retrying',
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
  ) {
    const config = await this.pluginConfigService.findByOrganizationAndPlugin(
      org.id,
      pluginName,
    );

    if (!config) {
      throw new NotFoundException(
        `Plugin configuration for '${pluginName}' not found`,
      );
    }

    const queryBuilder = this.syncLogRepo
      .createQueryBuilder('log')
      .leftJoinAndSelect('log.appointment', 'appointment')
      .where('log.pluginConfigId = :pluginConfigId', {
        pluginConfigId: config.id,
      })
      .orderBy('log.createdAt', 'DESC');

    if (operationType) {
      queryBuilder.andWhere('log.operationType = :operationType', {
        operationType,
      });
    }

    if (syncStatus) {
      queryBuilder.andWhere('log.syncStatus = :syncStatus', { syncStatus });
    }

    const limitValue = Math.min(limit || 50, 100);
    const offsetValue = offset || 0;

    queryBuilder.limit(limitValue).offset(offsetValue);

    const [logs, total] = await Promise.all([
      queryBuilder.getMany(),
      queryBuilder.getCount(),
    ]);

    return {
      logs: logs.map((log) => ({
        id: log.id,
        pluginName: pluginName,
        appointment: log.appointment
          ? {
              id: log.appointment.id,
              start: log.appointment.start,
              end: log.appointment.end,
              status: log.appointment.status,
            }
          : null,
        externalId: log.externalId,
        operationType: log.operationType,
        syncStatus: log.syncStatus,
        message: log.message,
        errors: log.errors,
        warnings: log.warnings,
        metadata: log.metadata,
        responseTimeMs: log.responseTimeMs,
        retryAttempt: log.retryAttempt,
        createdAt: log.createdAt,
      })),
      total,
      limit: limitValue,
      offset: offsetValue,
    };
  }
}
