import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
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
} from '@nestjs/swagger';
import { CalendarPluginConfigService } from '../services/calendar-plugin-config.service';
import { PluginFactoryService } from '../services/plugin-factory.service';
import { CreateCalendarPluginConfigDto } from '../dto/create-calendar-plugin-config.dto';
import { UpdateCalendarPluginConfigDto } from '../dto/update-calendar-plugin-config.dto';
import { PluginConfigurationSchema } from '../interfaces/plugin.interface';
import { AuthGuard } from '@/modules/auth/guards/auth.guard';
import { CalendarGuard } from '@/modules/calendars/guards/calendar.guard';
import { CurrentCalendar } from '@/modules/calendars/decorators/current-calendar.decorator';
import { Calendar } from '@/modules/calendars/entities/calendar.entity';
import { RequireContributorRole } from '@/modules/calendars/decorators/contributor-role.decorator';
import { ContributorRole } from '@/modules/calendars/entities/contributor.entity';

@ApiTags('Calendar Plugin Configuration')
@ApiBearerAuth('token')
@Controller('calendars/:calendarId/plugins')
@UseGuards(AuthGuard, CalendarGuard)
export class CalendarPluginConfigController {
  private readonly logger = new Logger(CalendarPluginConfigController.name);

  constructor(
    private readonly calendarPluginConfigService: CalendarPluginConfigService,
    private readonly pluginFactory: PluginFactoryService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Get all plugin configurations for calendar' })
  @RequireContributorRole(ContributorRole.MANAGER)
  @ApiResponse({
    status: 200,
    description: 'Calendar plugin configurations retrieved successfully',
  })
  async getCalendarPluginConfigs(@CurrentCalendar() calendar: Calendar) {
    return await this.calendarPluginConfigService.findByCalendar(calendar.id);
  }

  @Get('available')
  @ApiOperation({ summary: 'Get list of available plugins with their schemas' })
  @RequireContributorRole(ContributorRole.MANAGER)
  @ApiResponse({
    status: 200,
    description:
      'Available plugins with configuration schemas retrieved successfully',
  })
  getAvailablePluginsWithSchemas() {
    const pluginNames = this.pluginFactory.getAvailablePlugins();
    const plugins: Array<{
      name: string;
      version: string;
      supportedFeatures: string[];
      organizationSchema: PluginConfigurationSchema;
      calendarSchema: PluginConfigurationSchema;
    }> = [];

    for (const name of pluginNames) {
      const info = this.pluginFactory.getPluginInfo(name);
      const plugin = this.pluginFactory.getPlugin(name);

      if (
        info &&
        plugin &&
        typeof plugin.getOrganizationConfigurationSchema === 'function' &&
        typeof plugin.getCalendarConfigurationSchema === 'function'
      ) {
        plugins.push({
          ...info,
          organizationSchema: plugin.getOrganizationConfigurationSchema(),
          calendarSchema: plugin.getCalendarConfigurationSchema(),
        });
      }
    }

    return plugins;
  }

  @Get(':pluginName')
  @ApiOperation({ summary: 'Get specific calendar plugin configuration' })
  @RequireContributorRole(ContributorRole.MANAGER)
  @ApiResponse({
    status: 200,
    description: 'Calendar plugin configuration retrieved successfully',
  })
  @ApiResponse({ status: 404, description: 'Plugin configuration not found' })
  async getCalendarPluginConfig(
    @CurrentCalendar() calendar: Calendar,
    @Param('pluginName') pluginName: string,
  ) {
    const config =
      await this.calendarPluginConfigService.findByCalendarAndPlugin(
        calendar.id,
        pluginName,
      );

    if (!config) {
      throw new NotFoundException(
        `Plugin configuration for '${pluginName}' not found for this calendar`,
      );
    }

    return config;
  }

  @Get(':pluginName/schema')
  @ApiOperation({ summary: 'Get plugin configuration schema' })
  @RequireContributorRole(ContributorRole.MANAGER)
  @ApiResponse({
    status: 200,
    description: 'Plugin configuration schema retrieved successfully',
  })
  getPluginSchema(@Param('pluginName') pluginName: string) {
    const plugin = this.pluginFactory.getPlugin(pluginName);
    if (!plugin) {
      throw new NotFoundException(`Plugin '${pluginName}' not found`);
    }

    return {
      organizationSchema: plugin.getOrganizationConfigurationSchema?.(),
      calendarSchema: plugin.getCalendarConfigurationSchema?.(),
    };
  }

  @Post()
  @ApiOperation({ summary: 'Create new calendar plugin configuration' })
  @RequireContributorRole(ContributorRole.MANAGER)
  @ApiResponse({
    status: 201,
    description: 'Calendar plugin configuration created successfully',
  })
  @ApiResponse({ status: 400, description: 'Invalid configuration data' })
  async createCalendarPluginConfig(
    @CurrentCalendar() calendar: Calendar,
    @Body() createDto: CreateCalendarPluginConfigDto,
  ) {
    try {
      const availablePlugins = this.pluginFactory.getAvailablePlugins();
      if (!availablePlugins.includes(createDto.pluginName)) {
        throw new BadRequestException(
          `Plugin '${createDto.pluginName}' is not available`,
        );
      }

      return await this.calendarPluginConfigService.create(
        calendar.id,
        calendar.organization.id,
        createDto,
      );
    } catch (error) {
      this.logger.error(
        `Failed to create calendar plugin config: ${error.message}`,
      );
      throw error;
    }
  }

  @Put(':pluginName')
  @ApiOperation({ summary: 'Update calendar plugin configuration' })
  @RequireContributorRole(ContributorRole.MANAGER)
  @ApiResponse({
    status: 200,
    description: 'Calendar plugin configuration updated successfully',
  })
  @ApiResponse({ status: 404, description: 'Plugin configuration not found' })
  async updateCalendarPluginConfig(
    @CurrentCalendar() calendar: Calendar,
    @Param('pluginName') pluginName: string,
    @Body() updateDto: UpdateCalendarPluginConfigDto,
  ) {
    const existingConfig =
      await this.calendarPluginConfigService.findByCalendarAndPlugin(
        calendar.id,
        pluginName,
      );

    if (!existingConfig) {
      throw new NotFoundException(
        `Plugin configuration for '${pluginName}' not found for this calendar`,
      );
    }

    return await this.calendarPluginConfigService.update(
      existingConfig.id,
      updateDto,
    );
  }

  @Delete(':pluginName')
  @ApiOperation({ summary: 'Delete calendar plugin configuration' })
  @RequireContributorRole(ContributorRole.MANAGER)
  @ApiResponse({
    status: 200,
    description: 'Calendar plugin configuration deleted successfully',
  })
  @ApiResponse({ status: 404, description: 'Plugin configuration not found' })
  async deleteCalendarPluginConfig(
    @CurrentCalendar() calendar: Calendar,
    @Param('pluginName') pluginName: string,
  ) {
    const config =
      await this.calendarPluginConfigService.findByCalendarAndPlugin(
        calendar.id,
        pluginName,
      );

    if (!config) {
      throw new NotFoundException(
        `Plugin configuration for '${pluginName}' not found for this calendar`,
      );
    }

    await this.calendarPluginConfigService.delete(config.id);
    return { message: 'Calendar plugin configuration deleted successfully' };
  }

  @Post(':pluginName/test')
  @ApiOperation({ summary: 'Test calendar plugin connection' })
  @RequireContributorRole(ContributorRole.MANAGER)
  @ApiResponse({ status: 200, description: 'Connection test completed' })
  async testCalendarPluginConnection(
    @CurrentCalendar() calendar: Calendar,
    @Param('pluginName') pluginName: string,
    @Body()
    testDto?: {
      credentials?: Record<string, any>;
      settings?: Record<string, any>;
    },
  ) {
    try {
      let testConfig;

      if (testDto?.credentials || testDto?.settings) {
        testConfig = {
          calendarId: calendar.id,
          organizationId: calendar.organization.id,
          overrideOrganizationConfig: true,
          credentials: testDto.credentials || {},
          settings: testDto.settings || {},
        };
      } else {
        testConfig =
          await this.calendarPluginConfigService.getMergedConfiguration(
            calendar.id,
            pluginName,
          );

        if (!testConfig) {
          throw new NotFoundException(
            `No effective configuration found for plugin '${pluginName}' on this calendar`,
          );
        }
      }

      const plugin = this.pluginFactory.getPlugin(pluginName);
      if (!plugin) {
        throw new NotFoundException(`Plugin '${pluginName}' not found`);
      }

      const result = await plugin.testConnection(testConfig);

      return {
        success: result,
        message: result ? 'Connection successful' : 'Connection failed',
        testedAt: new Date(),
      };
    } catch (error) {
      this.logger.error(
        `Calendar plugin connection test failed: ${error.message}`,
      );
      return {
        success: false,
        message: error.message,
        testedAt: new Date(),
      };
    }
  }

  @Post(':pluginName/enable')
  @RequireContributorRole(ContributorRole.MANAGER)
  @ApiOperation({ summary: 'Enable calendar plugin' })
  @ApiResponse({
    status: 200,
    description: 'Calendar plugin enabled successfully',
  })
  async enableCalendarPlugin(
    @CurrentCalendar() calendar: Calendar,
    @Param('pluginName') pluginName: string,
  ) {
    const config =
      await this.calendarPluginConfigService.findByCalendarAndPlugin(
        calendar.id,
        pluginName,
      );

    if (!config) {
      throw new NotFoundException(
        `Plugin configuration for '${pluginName}' not found for this calendar`,
      );
    }

    await this.calendarPluginConfigService.update(config.id, { enabled: true });
    return { message: 'Calendar plugin enabled successfully' };
  }

  @Post(':pluginName/disable')
  @ApiOperation({ summary: 'Disable calendar plugin' })
  @RequireContributorRole(ContributorRole.MANAGER)
  @ApiResponse({
    status: 200,
    description: 'Calendar plugin disabled successfully',
  })
  async disableCalendarPlugin(
    @CurrentCalendar() calendar: Calendar,
    @Param('pluginName') pluginName: string,
  ) {
    const config =
      await this.calendarPluginConfigService.findByCalendarAndPlugin(
        calendar.id,
        pluginName,
      );

    if (!config) {
      throw new NotFoundException(
        `Plugin configuration for '${pluginName}' not found for this calendar`,
      );
    }

    await this.calendarPluginConfigService.update(config.id, {
      enabled: false,
    });
    return { message: 'Calendar plugin disabled successfully' };
  }
}
