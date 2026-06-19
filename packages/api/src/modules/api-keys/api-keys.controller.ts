import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { ActiveOrganization } from '../../common/decorators/active-organization.decorator';
import { OrganizationRole } from '../../common/enums/organization-role.enum';
import { ActiveUser } from '../auth/decorators/active-user.decorator';
import type { ActiveUserData } from '../auth/interfaces/active-user.interface';
import { Membership } from '../memberships/entities/membership.entity';
import { Organization } from '../organizations/entities/organization.entity';
import { RequirePermissions } from '../rbac/decorators/require-permissions.decorator';
import { Role } from '../rbac/enums/role.enum';
import { RbacService } from '../rbac/rbac.service';
import { RoleKey } from '../rbac/rbac.types';
import { UsersService } from '../users/users.service';
import { ApiKeysService } from './api-keys.service';
import { ApiKeyCreatedResponseDto } from './dto/api-key-created-response.dto';
import { ApiKeyQueryDto } from './dto/api-key-query.dto';
import { CreateApiKeyDto } from './dto/create-api-key.dto';
import { PaginatedApiKeyResponseDto } from './dto/paginated-api-key-response.dto';

@ApiTags('API Keys')
@ApiBearerAuth('access_token')
@Controller('organizations/:organizationId/api-keys')
export class ApiKeysController {
  constructor(
    private readonly apiKeysService: ApiKeysService,
    private readonly rbacService: RbacService,
    private readonly usersService: UsersService,
  ) {}

  @Post()
  @RequirePermissions(['organization:apiKeys.manage'])
  @ApiOperation({ summary: 'Create API Key' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiResponse({ status: 201, description: 'API key created', type: ApiKeyCreatedResponseDto })
  @ApiResponse({ status: 403, description: 'API keys disabled or scope exceeds permissions' })
  async create(
    @ActiveOrganization('organization') organization: Organization,
    @ActiveOrganization('membership') membership: Membership | null,
    @ActiveUser() user: ActiveUserData,
    @Body() dto: CreateApiKeyDto,
  ): Promise<ApiKeyCreatedResponseDto> {
    const currentUser = await this.usersService.findById(user.userId);
    const isGlobalAdmin = currentUser.role === Role.ADMIN;

    const creatorPermissions = isGlobalAdmin ? null : this.resolveCreatorPermissions(membership);

    const { key, record } = await this.apiKeysService.create(
      organization.id,
      user.userId,
      dto,
      creatorPermissions,
    );

    return { ...record, key };
  }

  private resolveCreatorPermissions(membership: Membership | null): string[] {
    if (!membership) {
      return [];
    }

    const orgRole = membership.role;
    const roleKeys: RoleKey[] = [`organization:${orgRole}` as RoleKey];

    if (orgRole === OrganizationRole.OWNER) {
      roleKeys.push('calendar:owner' as RoleKey, 'form:owner' as RoleKey);
    } else if (orgRole === OrganizationRole.ADMIN) {
      roleKeys.push('calendar:editor' as RoleKey, 'form:editor' as RoleKey);
    }

    return roleKeys.flatMap((roleKey) => this.rbacService.getPermissionsForRole(roleKey));
  }

  @Get()
  @RequirePermissions(['organization:apiKeys.read'])
  @ApiOperation({ summary: 'List API Keys' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiResponse({
    status: 200,
    description: 'Paginated list of API keys',
    type: PaginatedApiKeyResponseDto,
  })
  async findAll(
    @ActiveOrganization('organization') organization: Organization,
    @Query() query: ApiKeyQueryDto,
  ): Promise<PaginatedApiKeyResponseDto> {
    return this.apiKeysService.findAllByOrg(organization.id, query);
  }

  @Delete(':keyId')
  @RequirePermissions(['organization:apiKeys.manage'])
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Revoke API Key' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'keyId', description: 'API Key ID', format: 'uuid' })
  @ApiResponse({ status: 204, description: 'API key revoked' })
  @ApiResponse({ status: 404, description: 'API key not found' })
  async revoke(
    @ActiveOrganization('organization') organization: Organization,
    @Param('keyId', ParseUUIDPipe) keyId: string,
    @ActiveUser() user: ActiveUserData,
  ): Promise<void> {
    await this.apiKeysService.revoke(organization.id, keyId, user.userId);
  }

  @Delete(':keyId/permanent')
  @RequirePermissions(['organization:apiKeys.manage'])
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete API Key' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'keyId', description: 'API Key ID', format: 'uuid' })
  @ApiResponse({ status: 204, description: 'API key deleted' })
  @ApiResponse({ status: 400, description: 'API key must be revoked first' })
  @ApiResponse({ status: 404, description: 'API key not found' })
  async remove(
    @ActiveOrganization('organization') organization: Organization,
    @Param('keyId', ParseUUIDPipe) keyId: string,
    @ActiveUser() user: ActiveUserData,
  ): Promise<void> {
    await this.apiKeysService.softDelete(organization.id, keyId, user.userId);
  }
}
