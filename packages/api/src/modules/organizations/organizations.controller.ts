import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  forwardRef,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { plainToInstance } from 'class-transformer';

import { ActiveOrganization } from '../../common/decorators/active-organization.decorator';
import { OrganizationRole } from '../../common/enums/organization-role.enum';
import { LOGO_VALIDATION } from '../../storage/constants/storage.constants';
import { LogoValidationPipe } from '../../storage/file-validation.pipe';
import { ActiveUser } from '../auth/decorators/active-user.decorator';
import type { ActiveUserData } from '../auth/interfaces/active-user.interface';
import { Membership } from '../memberships/entities/membership.entity';
import { MembershipsService } from '../memberships/memberships.service';
import { RequirePermissions } from '../rbac/decorators/require-permissions.decorator';
import { AddPluginQuotaDto } from './dto/add-plugin-quota.dto';
import { AdminOrganizationQueryDto } from './dto/admin-organization-query.dto';
import { PaginatedAdminOrganizationResponseDto } from './dto/admin-organization-response.dto';
import { CreateOrganizationDto } from './dto/create-organization.dto';
import { CreateQuotaDto } from './dto/create-quota.dto';
import { OrganizationQueryDto } from './dto/organization-query.dto';
import { OrganizationResponseDto } from './dto/organization-response.dto';
import { OrganizationStatsResponseDto } from './dto/organization-stats-response.dto';
import { PaginatedOrganizationResponseDto } from './dto/paginated-organization-response.dto';
import { PluginQuotaResponseDto, QuotaResponseDto } from './dto/quota-response.dto';
import { UpdateOrganizationDto } from './dto/update-organization.dto';
import { UpdatePluginQuotaDto } from './dto/update-plugin-quota.dto';
import { UpdateQuotaDto } from './dto/update-quota.dto';
import { AppointmentStatsResponseDto } from './dto/stats/appointment-stats.dto';
import { StatusStatsResponseDto } from './dto/stats/status-stats.dto';
import { ClientStatsResponseDto } from './dto/stats/client-stats.dto';
import {
  AnalyticsQueryDto,
  AnalyticsPeriod,
  AnalyticsStatsResponseDto,
} from './dto/stats/analytics-stats.dto';
import { QuotasStatsResponseDto } from './dto/stats/quotas-stats.dto';
import { UpcomingQueryDto, UpcomingStatsResponseDto } from './dto/stats/upcoming-stats.dto';
import { ActivityQueryDto, ActivityStatsResponseDto } from './dto/stats/activity-stats.dto';
import { Organization } from './entities/organization.entity';
import { BookingRegistryService } from '../booking-registry/booking-registry.service';
import { OrgBookingInstanceResponseDto } from '../booking-registry/dto/org-booking-instance-response.dto';
import { OrganizationsService } from './organizations.service';
import { OrganizationQuotaService } from './services/organization-quota.service';
import { StatsService } from './services/stats.service';

@ApiTags('Organizations')
@ApiBearerAuth('access_token')
@Controller('organizations')
export class OrganizationsController {
  constructor(
    private readonly organizationsService: OrganizationsService,
    @Inject(forwardRef(() => MembershipsService))
    private readonly membershipsService: MembershipsService,
    private readonly quotaService: OrganizationQuotaService,
    private readonly statsService: StatsService,
    private readonly bookingRegistryService: BookingRegistryService,
  ) {}

  @Get()
  @RequirePermissions(['global:organizations.read'])
  @ApiOperation({ summary: 'List All Organizations' })
  @ApiResponse({
    status: 200,
    description: 'Paginated list of all organizations with stats',
    type: PaginatedAdminOrganizationResponseDto,
  })
  @ApiResponse({ status: 403, description: 'Insufficient permissions' })
  async findAll(
    @Query() query: AdminOrganizationQueryDto,
  ): Promise<PaginatedAdminOrganizationResponseDto> {
    return this.organizationsService.findAllPaginated(query);
  }

  @Post()
  @ApiOperation({ summary: 'Create Organization' })
  @ApiResponse({ status: 201, description: 'Organization created', type: OrganizationResponseDto })
  @ApiResponse({ status: 400, description: 'Invalid request body' })
  async create(
    @ActiveUser() activeUser: ActiveUserData,
    @Body() dto: CreateOrganizationDto,
  ): Promise<OrganizationResponseDto> {
    return this.organizationsService.create(activeUser.userId, dto);
  }

  @Get('me')
  @ApiOperation({ summary: 'List My Organizations' })
  @ApiResponse({
    status: 200,
    description: 'Paginated list of user organizations with roles',
    type: PaginatedOrganizationResponseDto,
  })
  async findMyOrganizations(
    @ActiveUser() activeUser: ActiveUserData,
    @Query() query: OrganizationQueryDto,
  ): Promise<PaginatedOrganizationResponseDto> {
    return this.organizationsService.findUserOrganizationsPaginated(activeUser.userId, query);
  }

  @Get(':organizationId')
  @RequirePermissions(['organization:org.read'])
  @ApiOperation({ summary: 'Get Organization' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'Organization details', type: OrganizationResponseDto })
  @ApiResponse({ status: 403, description: 'Not a member' })
  @ApiResponse({ status: 404, description: 'Organization not found' })
  findOne(@ActiveOrganization('organization') organization: Organization): OrganizationResponseDto {
    return organization;
  }

  @Patch(':organizationId')
  @RequirePermissions(['organization:org.update'])
  @ApiOperation({ summary: 'Update Organization' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'Organization updated', type: OrganizationResponseDto })
  @ApiResponse({
    status: 403,
    description: 'Insufficient permissions or not owner for ownership transfer',
  })
  @ApiResponse({ status: 404, description: 'Target user not a member (for ownership transfer)' })
  @ApiResponse({ status: 409, description: 'Slug already exists' })
  async update(
    @ActiveUser() activeUser: ActiveUserData,
    @ActiveOrganization('organization') organization: Organization,
    @ActiveOrganization('membership') membership: Membership,
    @Body() dto: UpdateOrganizationDto,
  ): Promise<OrganizationResponseDto> {
    if (dto.ownerId) {
      if (membership.role !== OrganizationRole.OWNER) {
        throw new ForbiddenException('Only the owner can transfer ownership');
      }
      await this.membershipsService.transferOwnership(
        organization.id,
        membership.user.id,
        dto.ownerId,
      );
    }
    return this.organizationsService.update(organization.id, dto, activeUser.userId);
  }

  @Delete(':organizationId')
  @RequirePermissions(['organization:org.delete'])
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete Organization' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiResponse({ status: 204, description: 'Organization deleted' })
  @ApiResponse({ status: 403, description: 'Only owner can delete' })
  async delete(
    @ActiveUser() activeUser: ActiveUserData,
    @ActiveOrganization('organization') organization: Organization,
  ): Promise<void> {
    await this.organizationsService.delete(organization.id, activeUser.userId);
  }

  @Patch(':organizationId/logo')
  @RequirePermissions(['organization:org.update'])
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: LOGO_VALIDATION.maxSize },
    }),
  )
  @ApiOperation({ summary: 'Upload Organization Logo' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: {
        file: {
          type: 'string',
          format: 'binary',
          description: `Logo image (max ${LOGO_VALIDATION.maxSize / (1024 * 1024)}MB, allowed: ${LOGO_VALIDATION.allowedMimeTypes.join(', ')})`,
        },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Logo uploaded successfully',
    type: OrganizationResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Invalid file type or size' })
  @ApiResponse({ status: 422, description: 'File validation failed' })
  async uploadLogo(
    @ActiveOrganization('organization') organization: Organization,
    @UploadedFile(LogoValidationPipe) file: Express.Multer.File,
  ): Promise<OrganizationResponseDto> {
    return this.organizationsService.uploadLogo(organization.id, file);
  }

  @Delete(':organizationId/logo')
  @RequirePermissions(['organization:org.update'])
  @ApiOperation({ summary: 'Delete Organization Logo' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiResponse({
    status: 200,
    description: 'Logo deleted successfully',
    type: OrganizationResponseDto,
  })
  @ApiResponse({ status: 404, description: 'No logo to delete' })
  async deleteLogo(
    @ActiveOrganization('organization') organization: Organization,
  ): Promise<OrganizationResponseDto> {
    return this.organizationsService.deleteLogo(organization.id);
  }

  @Get(':organizationId/stats/appointments')
  @RequirePermissions(['organization:org.read'])
  @ApiOperation({ summary: 'Get Appointment Stats' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiResponse({
    status: 200,
    description: 'Appointment counts and series data',
    type: AppointmentStatsResponseDto,
  })
  @ApiResponse({ status: 403, description: 'Insufficient permissions' })
  @ApiResponse({ status: 404, description: 'Organization not found' })
  async getAppointmentStats(
    @ActiveUser() activeUser: ActiveUserData,
    @Param('organizationId', ParseUUIDPipe) organizationId: string,
  ): Promise<AppointmentStatsResponseDto> {
    return this.statsService.getAppointmentStats(organizationId, activeUser.userId);
  }

  @Get(':organizationId/stats/status')
  @RequirePermissions(['organization:org.read'])
  @ApiOperation({ summary: 'Get Status Stats' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiResponse({
    status: 200,
    description: 'Confirmations, cancellations, and status breakdown',
    type: StatusStatsResponseDto,
  })
  @ApiResponse({ status: 403, description: 'Insufficient permissions' })
  @ApiResponse({ status: 404, description: 'Organization not found' })
  async getStatusStats(
    @ActiveUser() activeUser: ActiveUserData,
    @Param('organizationId', ParseUUIDPipe) organizationId: string,
  ): Promise<StatusStatsResponseDto> {
    return this.statsService.getStatusStats(organizationId, activeUser.userId);
  }

  @Get(':organizationId/stats/clients')
  @RequirePermissions(['organization:org.read'])
  @ApiOperation({ summary: 'Get Client Stats' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiResponse({
    status: 200,
    description: 'Client counts and series data',
    type: ClientStatsResponseDto,
  })
  @ApiResponse({ status: 403, description: 'Insufficient permissions' })
  @ApiResponse({ status: 404, description: 'Organization not found' })
  async getClientStats(
    @ActiveUser() activeUser: ActiveUserData,
    @Param('organizationId', ParseUUIDPipe) organizationId: string,
  ): Promise<ClientStatsResponseDto> {
    return this.statsService.getClientStats(organizationId, activeUser.userId);
  }

  @Get(':organizationId/stats/analytics')
  @RequirePermissions(['organization:org.read'])
  @ApiOperation({ summary: 'Get Analytics Stats' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiResponse({
    status: 200,
    description: 'Calendar breakdown, peak hours, and peak days',
    type: AnalyticsStatsResponseDto,
  })
  @ApiResponse({ status: 403, description: 'Insufficient permissions' })
  @ApiResponse({ status: 404, description: 'Organization not found' })
  async getAnalyticsStats(
    @ActiveUser() activeUser: ActiveUserData,
    @Param('organizationId', ParseUUIDPipe) organizationId: string,
    @Query() query: AnalyticsQueryDto,
  ): Promise<AnalyticsStatsResponseDto> {
    return this.statsService.getAnalyticsStats(
      organizationId,
      activeUser.userId,
      query.period ?? AnalyticsPeriod.MONTH,
    );
  }

  @Get(':organizationId/stats/quotas')
  @RequirePermissions(['organization:org.read'])
  @ApiOperation({ summary: 'Get Quotas Stats' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiResponse({
    status: 200,
    description: 'Resource usage limits',
    type: QuotasStatsResponseDto,
  })
  @ApiResponse({ status: 403, description: 'Insufficient permissions' })
  @ApiResponse({ status: 404, description: 'Organization not found' })
  async getQuotasStats(
    @Param('organizationId', ParseUUIDPipe) organizationId: string,
  ): Promise<QuotasStatsResponseDto> {
    return this.statsService.getQuotasStats(organizationId);
  }

  @Get(':organizationId/stats/upcoming')
  @RequirePermissions(['organization:org.read'])
  @ApiOperation({ summary: 'Get Upcoming Appointments' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiResponse({
    status: 200,
    description: 'Upcoming appointments',
    type: UpcomingStatsResponseDto,
  })
  @ApiResponse({ status: 403, description: 'Insufficient permissions' })
  @ApiResponse({ status: 404, description: 'Organization not found' })
  async getUpcomingStats(
    @ActiveUser() activeUser: ActiveUserData,
    @Param('organizationId', ParseUUIDPipe) organizationId: string,
    @Query() query: UpcomingQueryDto,
  ): Promise<UpcomingStatsResponseDto> {
    return this.statsService.getUpcomingStats(organizationId, activeUser.userId, query.limit ?? 5);
  }

  @Get(':organizationId/stats/activity')
  @RequirePermissions(['organization:org.read'])
  @ApiOperation({ summary: 'Get Recent Activity' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiResponse({
    status: 200,
    description: 'Recent audit activity',
    type: ActivityStatsResponseDto,
  })
  @ApiResponse({ status: 403, description: 'Insufficient permissions' })
  @ApiResponse({ status: 404, description: 'Organization not found' })
  async getActivityStats(
    @ActiveUser() activeUser: ActiveUserData,
    @Param('organizationId', ParseUUIDPipe) organizationId: string,
    @Query() query: ActivityQueryDto,
  ): Promise<ActivityStatsResponseDto> {
    return this.statsService.getActivityStats(organizationId, activeUser.userId, query.limit ?? 5);
  }

  @Get(':organizationId/booking-instances')
  @RequirePermissions(['organization:org.read'])
  @ApiOperation({ summary: 'List Booking Instances' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiResponse({
    status: 200,
    description: 'Active booking instances for the organization',
    type: [OrgBookingInstanceResponseDto],
  })
  @ApiResponse({ status: 403, description: 'Insufficient permissions' })
  async getBookingInstances(
    @ActiveOrganization('organization') organization: Organization,
  ): Promise<OrgBookingInstanceResponseDto[]> {
    const instances = await this.bookingRegistryService.findByOrganization(organization.id);
    const mapped = instances.map((inst) => ({
      ...inst,
      organizationSlug: inst.organization?.slug ?? null,
    }));
    return plainToInstance(OrgBookingInstanceResponseDto, mapped, {
      excludeExtraneousValues: true,
    });
  }

  @Get(':organizationId/stats')
  @RequirePermissions(['global:organizations.read'])
  @ApiOperation({ summary: 'Get Organization Stats' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiResponse({
    status: 200,
    description: 'Organization statistics',
    type: OrganizationStatsResponseDto,
  })
  @ApiResponse({ status: 403, description: 'Insufficient permissions' })
  @ApiResponse({ status: 404, description: 'Organization not found' })
  async getOrganizationStats(
    @Param('organizationId', ParseUUIDPipe) organizationId: string,
  ): Promise<OrganizationStatsResponseDto> {
    return this.organizationsService.getOrganizationStats(organizationId);
  }

  @Get(':organizationId/quota')
  @RequirePermissions(['global:admin.provision'])
  @ApiOperation({ summary: 'Get quota' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'Organization quota', type: QuotaResponseDto })
  @ApiResponse({ status: 404, description: 'Quota not found' })
  async getQuota(
    @Param('organizationId', ParseUUIDPipe) organizationId: string,
  ): Promise<QuotaResponseDto | null> {
    const quota = await this.quotaService.getQuota(organizationId);
    if (!quota) {
      return null;
    }

    return {
      id: quota.id,
      organizationId,
      maxUsers: quota.maxUsers,
      maxCalendars: quota.maxCalendars,
      maxForms: quota.maxForms,
      isActive: quota.isActive,
      apiKeysEnabled: quota.apiKeysEnabled,
      plugins: (quota.plugins || []).map((p) => ({
        id: p.id,
        pluginId: p.pluginId,
        isProvisioned: p.isProvisioned,
        provisionedAt: p.provisionedAt,
        createdAt: p.createdAt,
        updatedAt: p.updatedAt,
      })),
      createdAt: quota.createdAt,
      updatedAt: quota.updatedAt,
    };
  }

  @Post(':organizationId/quota')
  @RequirePermissions(['global:admin.provision'])
  @ApiOperation({ summary: 'Create quota' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiBody({ type: CreateQuotaDto })
  @ApiResponse({ status: 201, description: 'Quota created', type: QuotaResponseDto })
  @ApiResponse({ status: 409, description: 'Quota already exists' })
  async createQuota(
    @Param('organizationId', ParseUUIDPipe) organizationId: string,
    @ActiveUser() user: ActiveUserData,
    @Body() dto: CreateQuotaDto,
  ): Promise<QuotaResponseDto> {
    const quota = await this.quotaService.createQuota(organizationId, dto, user.userId);

    return {
      id: quota.id,
      organizationId,
      maxUsers: quota.maxUsers,
      maxCalendars: quota.maxCalendars,
      maxForms: quota.maxForms,
      isActive: quota.isActive,
      apiKeysEnabled: quota.apiKeysEnabled,
      plugins: [],
      createdAt: quota.createdAt,
      updatedAt: quota.updatedAt,
    };
  }

  @Patch(':organizationId/quota')
  @RequirePermissions(['global:admin.provision'])
  @ApiOperation({ summary: 'Update quota' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiBody({ type: UpdateQuotaDto })
  @ApiResponse({ status: 200, description: 'Quota updated', type: QuotaResponseDto })
  @ApiResponse({ status: 404, description: 'Quota not found' })
  async updateQuota(
    @Param('organizationId', ParseUUIDPipe) organizationId: string,
    @ActiveUser() user: ActiveUserData,
    @Body() dto: UpdateQuotaDto,
  ): Promise<QuotaResponseDto> {
    const quota = await this.quotaService.updateQuota(organizationId, dto, user.userId);

    return {
      id: quota.id,
      organizationId,
      maxUsers: quota.maxUsers,
      maxCalendars: quota.maxCalendars,
      maxForms: quota.maxForms,
      isActive: quota.isActive,
      apiKeysEnabled: quota.apiKeysEnabled,
      plugins: (quota.plugins || []).map((p) => ({
        id: p.id,
        pluginId: p.pluginId,
        isProvisioned: p.isProvisioned,
        provisionedAt: p.provisionedAt,
        createdAt: p.createdAt,
        updatedAt: p.updatedAt,
      })),
      createdAt: quota.createdAt,
      updatedAt: quota.updatedAt,
    };
  }

  @Delete(':organizationId/quota')
  @RequirePermissions(['global:admin.provision'])
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete quota' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiResponse({ status: 204, description: 'Quota deleted' })
  @ApiResponse({ status: 404, description: 'Quota not found' })
  async deleteQuota(
    @Param('organizationId', ParseUUIDPipe) organizationId: string,
    @ActiveUser() user: ActiveUserData,
  ): Promise<void> {
    await this.quotaService.deleteQuota(organizationId, user.userId);
  }

  @Post(':organizationId/quota/plugins')
  @RequirePermissions(['global:admin.provision'])
  @ApiOperation({ summary: 'Add plugin quota' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiBody({ type: AddPluginQuotaDto })
  @ApiResponse({ status: 201, description: 'Plugin added to quota', type: PluginQuotaResponseDto })
  @ApiResponse({ status: 404, description: 'Quota not found' })
  @ApiResponse({ status: 409, description: 'Plugin already provisioned' })
  async addPluginQuota(
    @Param('organizationId', ParseUUIDPipe) organizationId: string,
    @ActiveUser() user: ActiveUserData,
    @Body() dto: AddPluginQuotaDto,
  ): Promise<PluginQuotaResponseDto> {
    const pluginQuota = await this.quotaService.addPluginQuota(organizationId, dto, user.userId);

    return {
      id: pluginQuota.id,
      pluginId: pluginQuota.pluginId,
      isProvisioned: pluginQuota.isProvisioned,
      provisionedAt: pluginQuota.provisionedAt,
      createdAt: pluginQuota.createdAt,
      updatedAt: pluginQuota.updatedAt,
    };
  }

  @Patch(':organizationId/quota/plugins/:pluginQuotaId')
  @RequirePermissions(['global:admin.provision'])
  @ApiOperation({ summary: 'Update plugin quota' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'pluginQuotaId', description: 'Plugin Quota ID', format: 'uuid' })
  @ApiBody({ type: UpdatePluginQuotaDto })
  @ApiResponse({ status: 200, description: 'Plugin quota updated', type: PluginQuotaResponseDto })
  @ApiResponse({ status: 404, description: 'Plugin quota not found' })
  async updatePluginQuotaById(
    @Param('organizationId', ParseUUIDPipe) organizationId: string,
    @Param('pluginQuotaId', ParseUUIDPipe) pluginQuotaId: string,
    @ActiveUser() user: ActiveUserData,
    @Body() dto: UpdatePluginQuotaDto,
  ): Promise<PluginQuotaResponseDto> {
    const pluginQuota = await this.quotaService.updatePluginQuotaById(
      organizationId,
      pluginQuotaId,
      dto,
      user.userId,
    );

    return {
      id: pluginQuota.id,
      pluginId: pluginQuota.pluginId,
      isProvisioned: pluginQuota.isProvisioned,
      provisionedAt: pluginQuota.provisionedAt,
      createdAt: pluginQuota.createdAt,
      updatedAt: pluginQuota.updatedAt,
    };
  }

  @Delete(':organizationId/quota/plugins/:pluginQuotaId')
  @RequirePermissions(['global:admin.provision'])
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remove plugin quota' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'pluginQuotaId', description: 'Plugin Quota ID', format: 'uuid' })
  @ApiResponse({ status: 204, description: 'Plugin removed from quota' })
  @ApiResponse({ status: 404, description: 'Plugin quota not found' })
  async removePluginQuota(
    @Param('organizationId', ParseUUIDPipe) organizationId: string,
    @Param('pluginQuotaId', ParseUUIDPipe) pluginQuotaId: string,
    @ActiveUser() user: ActiveUserData,
  ): Promise<void> {
    await this.quotaService.removePluginQuotaById(organizationId, pluginQuotaId, user.userId);
  }
}
