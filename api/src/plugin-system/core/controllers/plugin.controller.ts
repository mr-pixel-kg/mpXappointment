import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiParam,
} from '@nestjs/swagger';
import { PluginManagerService } from '../services/plugin-manager.service';
import {
  ActivatePluginDto,
  UpdatePluginConfigDto,
} from '../dto/activate-plugin.dto';
import { Auth } from '@/modules/auth/decorators/auth.decorator';
import { AuthType } from '@/modules/auth/enums/auth-type.enum';
import { CurrentOrganization } from '@/modules/organizations/decorators/current-organization.decorator';
import { Organization } from '@/modules/organizations/entities/organization.entity';
import { CurrentCalendar } from '@/modules/calendars/decorators/current-calendar.decorator';
import { Calendar } from '@/modules/calendars/entities/calendar.entity';
import { RequiredMembershipRole } from '@/modules/memberships/decorators/membership-role.decorator';
import { MembershipRole } from '@/modules/memberships/enums/membership-role.enum';

@ApiTags('Plugins')
@ApiBearerAuth()
@Controller()
@Auth(AuthType.Bearer)
export class PluginController {
  constructor(private readonly pluginManager: PluginManagerService) {}

  @Get('organizations/:organizationId/plugins/available')
  @ApiOperation({ summary: 'List available plugins for organization' })
  @ApiParam({
    name: 'organizationId',
    type: 'string',
    format: 'uuid',
    description: 'Organization UUID',
  })
  @RequiredMembershipRole(MembershipRole.MEMBER)
  async getAvailablePlugins(@CurrentOrganization() org: Organization) {
    return this.pluginManager.getAvailablePlugins(org.id);
  }

  @Post('organizations/:organizationId/plugins/:pluginId/activate')
  @ApiOperation({ summary: 'Activate a plugin for organization' })
  @ApiParam({
    name: 'organizationId',
    type: 'string',
    format: 'uuid',
    description: 'Organization UUID',
  })
  @ApiParam({ name: 'pluginId', description: 'Plugin ID' })
  @RequiredMembershipRole(MembershipRole.ADMIN)
  async activatePluginForOrganization(
    @Param('pluginId') pluginId: string,
    @Body() dto: ActivatePluginDto,
    @CurrentOrganization() org: Organization,
  ) {
    const activationId = await this.pluginManager.activatePlugin(
      pluginId,
      org.id,
      undefined,
      dto.baseConfig,
      dto.localConfig,
    );

    return {
      success: true,
      activationId,
      message: 'Plugin activated successfully at organization level',
    };
  }

  @Delete('organizations/:organizationId/plugins/:pluginId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Remove a plugin completely from organization (deletes all data)',
  })
  @ApiParam({
    name: 'organizationId',
    type: 'string',
    format: 'uuid',
    description: 'Organization UUID',
  })
  @ApiParam({ name: 'pluginId', description: 'Plugin ID' })
  @RequiredMembershipRole(MembershipRole.ADMIN)
  async removePluginFromOrganization(
    @Param('pluginId') pluginId: string,
    @CurrentOrganization() org: Organization,
  ) {
    await this.pluginManager.removePlugin(pluginId, org.id, undefined);

    return {
      success: true,
      message: 'Plugin removed successfully from organization',
    };
  }

  @Put('organizations/:organizationId/plugins/:pluginId/config')
  @ApiOperation({ summary: 'Update plugin configuration for organization' })
  @ApiParam({
    name: 'organizationId',
    type: 'string',
    format: 'uuid',
    description: 'Organization UUID',
  })
  @ApiParam({ name: 'pluginId', description: 'Plugin ID' })
  @RequiredMembershipRole(MembershipRole.ADMIN)
  async updateConfigForOrganization(
    @Param('pluginId') pluginId: string,
    @Body() dto: UpdatePluginConfigDto,
    @CurrentOrganization() org: Organization,
  ) {
    await this.pluginManager.updatePluginConfig(
      pluginId,
      org.id,
      undefined,
      dto.baseConfig || {},
      dto.localConfig || {},
    );

    return {
      success: true,
      message: 'Configuration updated successfully at organization level',
    };
  }

  @Get('organizations/:organizationId/plugins/:pluginId/health')
  @ApiOperation({ summary: 'Check plugin health for organization' })
  @ApiParam({
    name: 'organizationId',
    type: 'string',
    format: 'uuid',
    description: 'Organization UUID',
  })
  @ApiParam({ name: 'pluginId', description: 'Plugin ID' })
  @RequiredMembershipRole(MembershipRole.MEMBER)
  async checkHealthForOrganization(
    @Param('pluginId') pluginId: string,
    @CurrentOrganization() org: Organization,
  ) {
    return this.pluginManager.checkPluginHealth(pluginId, org.id, undefined);
  }

  @Get('organizations/:organizationId/plugins/usage')
  @ApiOperation({ summary: 'Get organization plugin usage' })
  @ApiParam({
    name: 'organizationId',
    type: 'string',
    format: 'uuid',
    description: 'Organization UUID',
  })
  @RequiredMembershipRole(MembershipRole.MEMBER)
  async getUsage(@CurrentOrganization() org: Organization) {
    return this.pluginManager.getOrganizationUsage(org.id);
  }

  @Get('organizations/:organizationId/plugins/:pluginId/config/resolved')
  @ApiOperation({
    summary: 'Get resolved plugin configuration for organization',
    description:
      'Returns the final merged configuration after applying inheritance rules',
  })
  @ApiParam({
    name: 'organizationId',
    type: 'string',
    format: 'uuid',
    description: 'Organization UUID',
  })
  @ApiParam({ name: 'pluginId', description: 'Plugin ID' })
  @RequiredMembershipRole(MembershipRole.MEMBER)
  async getResolvedConfigForOrganization(
    @Param('pluginId') pluginId: string,
    @CurrentOrganization() org: Organization,
  ) {
    return this.pluginManager.getResolvedConfig(pluginId, org.id, undefined);
  }

  @Get('organizations/:organizationId/plugins/:pluginId/config/hierarchy')
  @ApiOperation({
    summary: 'Get plugin configuration hierarchy for organization',
    description:
      'Returns the full configuration hierarchy showing base and local configs at each scope level',
  })
  @ApiParam({
    name: 'organizationId',
    type: 'string',
    format: 'uuid',
    description: 'Organization UUID',
  })
  @ApiParam({ name: 'pluginId', description: 'Plugin ID' })
  @RequiredMembershipRole(MembershipRole.MEMBER)
  async getConfigHierarchyForOrganization(
    @Param('pluginId') pluginId: string,
    @CurrentOrganization() org: Organization,
  ) {
    return this.pluginManager.getConfigHierarchy(pluginId, org.id, undefined);
  }

  @Get('organizations/:organizationId/plugins/:pluginId/schema')
  @ApiOperation({
    summary: 'Get plugin configuration schema',
    description:
      'Returns the hierarchical configuration schema for the plugin, defining base and scoped configuration fields',
  })
  @ApiParam({
    name: 'organizationId',
    type: 'string',
    format: 'uuid',
    description: 'Organization UUID',
  })
  @ApiParam({ name: 'pluginId', description: 'Plugin ID' })
  @RequiredMembershipRole(MembershipRole.MEMBER)
  getPluginSchema(
    @Param('pluginId') pluginId: string,
    @CurrentOrganization() _org: Organization,
  ) {
    return this.pluginManager.getPluginSchema(pluginId);
  }

  @Post(
    'organizations/:organizationId/calendars/:calendarId/plugins/:pluginId/activate',
  )
  @ApiOperation({ summary: 'Activate a plugin for calendar' })
  @ApiParam({
    name: 'organizationId',
    type: 'string',
    format: 'uuid',
    description: 'Organization UUID',
  })
  @ApiParam({
    name: 'calendarId',
    type: 'string',
    format: 'uuid',
    description: 'Calendar UUID',
  })
  @ApiParam({ name: 'pluginId', description: 'Plugin ID' })
  @RequiredMembershipRole(MembershipRole.ADMIN)
  async activatePluginForCalendar(
    @Param('pluginId') pluginId: string,
    @Body() dto: ActivatePluginDto,
    @CurrentOrganization() org: Organization,
    @CurrentCalendar() calendar: Calendar,
  ) {
    const activationId = await this.pluginManager.activatePlugin(
      pluginId,
      org.id,
      calendar.id,
      dto.baseConfig,
      dto.localConfig,
    );

    return {
      success: true,
      activationId,
      message: 'Plugin activated successfully at calendar level',
    };
  }

  @Delete(
    'organizations/:organizationId/calendars/:calendarId/plugins/:pluginId',
  )
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Remove a plugin completely from calendar (deletes all data)',
  })
  @ApiParam({
    name: 'organizationId',
    type: 'string',
    format: 'uuid',
    description: 'Organization UUID',
  })
  @ApiParam({
    name: 'calendarId',
    type: 'string',
    format: 'uuid',
    description: 'Calendar UUID',
  })
  @ApiParam({ name: 'pluginId', description: 'Plugin ID' })
  @RequiredMembershipRole(MembershipRole.ADMIN)
  async removePluginFromCalendar(
    @Param('pluginId') pluginId: string,
    @CurrentOrganization() org: Organization,
    @CurrentCalendar() calendar: Calendar,
  ) {
    await this.pluginManager.removePlugin(pluginId, org.id, calendar.id);

    return {
      success: true,
      message: 'Plugin removed successfully from calendar',
    };
  }

  @Put(
    'organizations/:organizationId/calendars/:calendarId/plugins/:pluginId/config',
  )
  @ApiOperation({ summary: 'Update plugin configuration for calendar' })
  @ApiParam({
    name: 'organizationId',
    type: 'string',
    format: 'uuid',
    description: 'Organization UUID',
  })
  @ApiParam({
    name: 'calendarId',
    type: 'string',
    format: 'uuid',
    description: 'Calendar UUID',
  })
  @ApiParam({ name: 'pluginId', description: 'Plugin ID' })
  @RequiredMembershipRole(MembershipRole.ADMIN)
  async updateConfigForCalendar(
    @Param('pluginId') pluginId: string,
    @Body() dto: UpdatePluginConfigDto,
    @CurrentOrganization() org: Organization,
    @CurrentCalendar() calendar: Calendar,
  ) {
    await this.pluginManager.updatePluginConfig(
      pluginId,
      org.id,
      calendar.id,
      dto.baseConfig || {},
      dto.localConfig || {},
    );

    return {
      success: true,
      message: 'Configuration updated successfully at calendar level',
    };
  }

  @Get(
    'organizations/:organizationId/calendars/:calendarId/plugins/:pluginId/schema',
  )
  @ApiOperation({
    summary: 'Get plugin configuration schema for calendar',
    description:
      'Returns the hierarchical configuration schema and inherited organization config',
  })
  @ApiParam({
    name: 'organizationId',
    type: 'string',
    format: 'uuid',
    description: 'Organization UUID',
  })
  @ApiParam({
    name: 'calendarId',
    type: 'string',
    format: 'uuid',
    description: 'Calendar UUID',
  })
  @ApiParam({ name: 'pluginId', description: 'Plugin ID' })
  @RequiredMembershipRole(MembershipRole.MEMBER)
  async getPluginSchemaForCalendar(
    @Param('pluginId') pluginId: string,
    @CurrentOrganization() org: Organization,
    @CurrentCalendar() calendar: Calendar,
  ) {
    return this.pluginManager.getPluginSchemaWithInheritance(
      pluginId,
      org.id,
      calendar.id,
    );
  }

  @Get(
    'organizations/:organizationId/calendars/:calendarId/plugins/:pluginId/health',
  )
  @ApiOperation({ summary: 'Check plugin health for calendar' })
  @ApiParam({
    name: 'organizationId',
    type: 'string',
    format: 'uuid',
    description: 'Organization UUID',
  })
  @ApiParam({
    name: 'calendarId',
    type: 'string',
    format: 'uuid',
    description: 'Calendar UUID',
  })
  @ApiParam({ name: 'pluginId', description: 'Plugin ID' })
  @RequiredMembershipRole(MembershipRole.MEMBER)
  async checkHealthForCalendar(
    @Param('pluginId') pluginId: string,
    @CurrentOrganization() org: Organization,
    @CurrentCalendar() calendar: Calendar,
  ) {
    return this.pluginManager.checkPluginHealth(pluginId, org.id, calendar.id);
  }

  @Get(
    'organizations/:organizationId/calendars/:calendarId/plugins/:pluginId/config/resolved',
  )
  @ApiOperation({
    summary: 'Get resolved plugin configuration for calendar',
    description:
      'Returns the final merged configuration after applying inheritance rules from organization',
  })
  @ApiParam({
    name: 'organizationId',
    type: 'string',
    format: 'uuid',
    description: 'Organization UUID',
  })
  @ApiParam({
    name: 'calendarId',
    type: 'string',
    format: 'uuid',
    description: 'Calendar UUID',
  })
  @ApiParam({ name: 'pluginId', description: 'Plugin ID' })
  @RequiredMembershipRole(MembershipRole.MEMBER)
  async getResolvedConfigForCalendar(
    @Param('pluginId') pluginId: string,
    @CurrentOrganization() org: Organization,
    @CurrentCalendar() calendar: Calendar,
  ) {
    return this.pluginManager.getResolvedConfig(pluginId, org.id, calendar.id);
  }

  @Get(
    'organizations/:organizationId/calendars/:calendarId/plugins/:pluginId/config/hierarchy',
  )
  @ApiOperation({
    summary: 'Get plugin configuration hierarchy for calendar',
    description:
      'Returns the full configuration hierarchy showing organization and calendar configs',
  })
  @ApiParam({
    name: 'organizationId',
    type: 'string',
    format: 'uuid',
    description: 'Organization UUID',
  })
  @ApiParam({
    name: 'calendarId',
    type: 'string',
    format: 'uuid',
    description: 'Calendar UUID',
  })
  @ApiParam({ name: 'pluginId', description: 'Plugin ID' })
  @RequiredMembershipRole(MembershipRole.MEMBER)
  async getConfigHierarchyForCalendar(
    @Param('pluginId') pluginId: string,
    @CurrentOrganization() org: Organization,
    @CurrentCalendar() calendar: Calendar,
  ) {
    return this.pluginManager.getConfigHierarchy(pluginId, org.id, calendar.id);
  }

  @Get('plugins/statistics')
  @ApiOperation({
    summary: 'Get plugin system statistics',
    description: 'System-wide statistics, typically for admin use',
  })
  getStatistics() {
    return this.pluginManager.getPluginStatistics();
  }
}
