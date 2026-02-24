import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { I18nLang } from 'nestjs-i18n';

import { ActiveCalendar } from '../../../common/decorators/active-calendar.decorator';
import { ActiveUser } from '../../auth/decorators/active-user.decorator';
import type { ActiveUserData } from '../../auth/interfaces/active-user.interface';
import { Calendar } from '../../calendars/entities/calendar.entity';
import { RequirePermissions } from '../../rbac/decorators/require-permissions.decorator';
import {
  InstallCalendarPluginDto,
  UpdateCalendarPluginDto,
} from '../dto/configure-calendar-plugin.dto';
import type { PluginListItemDto, PluginConfigDto } from '../dto/plugin-response.dto';
import { CalendarPluginsService } from '../services/calendar-plugins.service';
import { PluginIdEnum } from '../constants/plugin.constants';

@ApiTags('Calendar Plugins')
@ApiBearerAuth('access_token')
@Controller('organizations/:organizationId/calendars/:calendarId/plugins')
export class CalendarPluginsController {
  constructor(private readonly pluginsService: CalendarPluginsService) {}

  @Get()
  @RequirePermissions(['calendar:calendar.read'])
  @ApiOperation({ summary: 'List plugins' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'calendarId', description: 'Calendar ID', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'List of all plugins with status' })
  async getPlugins(
    @ActiveCalendar('calendar') calendar: Calendar,
    @I18nLang() lang: string,
  ): Promise<PluginListItemDto[]> {
    return this.pluginsService.getPlugins(calendar.organization.id, calendar.id, lang);
  }

  @Get(':pluginId')
  @RequirePermissions(['calendar:calendar.read'])
  @ApiOperation({ summary: 'Get plugin config' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'calendarId', description: 'Calendar ID', format: 'uuid' })
  @ApiParam({ name: 'pluginId', description: 'Plugin ID' })
  @ApiQuery({
    name: 'resolveSchema',
    required: false,
    type: Boolean,
    description: 'Whether to resolve dynamic options in the schema',
  })
  @ApiResponse({ status: 200, description: 'Plugin configuration' })
  @ApiResponse({ status: 404, description: 'Plugin not found' })
  async getPluginConfig(
    @ActiveCalendar('calendar') calendar: Calendar,
    @Param('pluginId') pluginId: PluginIdEnum,
    @Query('resolveSchema') resolveSchema?: string,
    @I18nLang() lang?: string,
  ): Promise<PluginConfigDto> {
    return this.pluginsService.getPluginConfig(calendar.id, pluginId, {
      resolveSchema: resolveSchema === 'true',
      lang,
    });
  }

  @Post(':pluginId')
  @RequirePermissions(['calendar:plugins.manage'])
  @ApiOperation({ summary: 'Install plugin' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'calendarId', description: 'Calendar ID', format: 'uuid' })
  @ApiParam({ name: 'pluginId', description: 'Plugin ID' })
  @ApiBody({ type: InstallCalendarPluginDto, required: false })
  @ApiResponse({ status: 201, description: 'Plugin installed' })
  @ApiResponse({ status: 403, description: 'Plugin not available for this calendar' })
  @ApiResponse({ status: 404, description: 'Plugin not found' })
  @ApiResponse({ status: 409, description: 'Plugin already installed' })
  async installPlugin(
    @ActiveCalendar('calendar') calendar: Calendar,
    @Param('pluginId') pluginId: PluginIdEnum,
    @ActiveUser() user: ActiveUserData,
    @Body() dto?: InstallCalendarPluginDto,
    @I18nLang() lang?: string,
  ): Promise<PluginConfigDto> {
    return this.pluginsService.installPlugin(
      calendar.organization.id,
      calendar.id,
      pluginId,
      user.userId,
      dto,
      lang,
    );
  }

  @Patch(':pluginId')
  @RequirePermissions(['calendar:plugins.manage'])
  @ApiOperation({ summary: 'Update plugin config' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'calendarId', description: 'Calendar ID', format: 'uuid' })
  @ApiParam({ name: 'pluginId', description: 'Plugin ID' })
  @ApiBody({ type: UpdateCalendarPluginDto })
  @ApiResponse({ status: 200, description: 'Plugin configuration updated' })
  @ApiResponse({ status: 404, description: 'Plugin not found' })
  async updatePlugin(
    @ActiveCalendar('calendar') calendar: Calendar,
    @Param('pluginId') pluginId: PluginIdEnum,
    @ActiveUser() user: ActiveUserData,
    @Body() dto: UpdateCalendarPluginDto,
    @I18nLang() lang?: string,
  ): Promise<PluginConfigDto> {
    return this.pluginsService.updatePlugin(calendar.id, pluginId, user.userId, dto, lang);
  }

  @Delete(':pluginId')
  @RequirePermissions(['calendar:plugins.manage'])
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remove plugin' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'calendarId', description: 'Calendar ID', format: 'uuid' })
  @ApiParam({ name: 'pluginId', description: 'Plugin ID' })
  @ApiResponse({ status: 204, description: 'Plugin removed' })
  @ApiResponse({ status: 404, description: 'Plugin not found' })
  async removePlugin(
    @ActiveCalendar('calendar') calendar: Calendar,
    @Param('pluginId') pluginId: PluginIdEnum,
    @ActiveUser() user: ActiveUserData,
  ): Promise<void> {
    await this.pluginsService.removePlugin(calendar.id, pluginId, user.userId);
  }
}
