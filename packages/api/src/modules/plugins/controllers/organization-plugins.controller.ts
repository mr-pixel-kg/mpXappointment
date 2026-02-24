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
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { I18nLang } from 'nestjs-i18n';

import { ActiveOrganization } from '../../../common/decorators/active-organization.decorator';
import { ActiveUser } from '../../auth/decorators/active-user.decorator';
import type { ActiveUserData } from '../../auth/interfaces/active-user.interface';
import { Organization } from '../../organizations/entities/organization.entity';
import { RequirePermissions } from '../../rbac/decorators/require-permissions.decorator';
import { ConfigureOrgPluginDto } from '../dto/configure-org-plugin.dto';
import type { PluginListItemDto, PluginConfigDto } from '../dto/plugin-response.dto';
import { OrganizationPluginsService } from '../services/organization-plugins.service';
import { PluginIdEnum } from '../constants/plugin.constants';

@ApiTags('Organization Plugins')
@ApiBearerAuth('access_token')
@Controller('organizations/:organizationId/plugins')
export class OrganizationPluginsController {
  constructor(private readonly pluginsService: OrganizationPluginsService) {}

  @Get()
  @RequirePermissions(['organization:org.read'])
  @ApiOperation({ summary: 'List plugins' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'List of all plugins with status' })
  async getPlugins(
    @ActiveOrganization('organization') organization: Organization,
    @I18nLang() lang: string,
  ): Promise<PluginListItemDto[]> {
    return this.pluginsService.getPlugins(organization.id, lang);
  }

  @Get(':pluginId')
  @RequirePermissions(['organization:org.read'])
  @ApiOperation({ summary: 'Get plugin config' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'pluginId', description: 'Plugin ID' })
  @ApiResponse({ status: 200, description: 'Plugin configuration' })
  @ApiResponse({ status: 404, description: 'Plugin not found' })
  async getPluginConfig(
    @ActiveOrganization('organization') organization: Organization,
    @Param('pluginId') pluginId: PluginIdEnum,
    @I18nLang() lang: string,
  ): Promise<PluginConfigDto> {
    return this.pluginsService.getPluginConfig(organization.id, pluginId, lang);
  }

  @Post(':pluginId')
  @RequirePermissions(['organization:plugins.manage'])
  @ApiOperation({ summary: 'Install plugin' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'pluginId', description: 'Plugin ID' })
  @ApiResponse({ status: 201, description: 'Plugin installed' })
  @ApiResponse({ status: 403, description: 'Plugin not provisioned' })
  @ApiResponse({ status: 404, description: 'Plugin not found' })
  @ApiResponse({ status: 409, description: 'Plugin already installed' })
  async installPlugin(
    @ActiveOrganization('organization') organization: Organization,
    @Param('pluginId') pluginId: PluginIdEnum,
    @ActiveUser() user: ActiveUserData,
    @I18nLang() lang: string,
  ): Promise<PluginConfigDto> {
    return this.pluginsService.installPlugin(organization.id, pluginId, user.userId, lang);
  }

  @Patch(':pluginId')
  @RequirePermissions(['organization:plugins.manage'])
  @ApiOperation({ summary: 'Update plugin config' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'pluginId', description: 'Plugin ID' })
  @ApiBody({ type: ConfigureOrgPluginDto })
  @ApiResponse({ status: 200, description: 'Plugin configuration updated' })
  @ApiResponse({ status: 403, description: 'Plugin not provisioned' })
  @ApiResponse({ status: 404, description: 'Plugin not found' })
  async updatePlugin(
    @ActiveOrganization('organization') organization: Organization,
    @Param('pluginId') pluginId: PluginIdEnum,
    @ActiveUser() user: ActiveUserData,
    @Body() dto: ConfigureOrgPluginDto,
    @I18nLang() lang: string,
  ): Promise<PluginConfigDto> {
    return this.pluginsService.updatePlugin(organization.id, pluginId, user.userId, dto, lang);
  }

  @Delete(':pluginId')
  @RequirePermissions(['organization:plugins.manage'])
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Uninstall plugin' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'pluginId', description: 'Plugin ID' })
  @ApiResponse({ status: 204, description: 'Plugin uninstalled' })
  @ApiResponse({ status: 404, description: 'Plugin not found' })
  async uninstallPlugin(
    @ActiveOrganization('organization') organization: Organization,
    @Param('pluginId') pluginId: PluginIdEnum,
    @ActiveUser() user: ActiveUserData,
  ): Promise<void> {
    await this.pluginsService.uninstallPlugin(organization.id, pluginId, user.userId);
  }
}
