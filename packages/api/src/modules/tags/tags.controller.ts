import { Body, Controller, Get, Put, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { ActiveOrganization } from '../../common/decorators/active-organization.decorator';
import { ActiveUser } from '../auth/decorators/active-user.decorator';
import type { ActiveUserData } from '../auth/interfaces/active-user.interface';
import { Organization } from '../organizations/entities/organization.entity';
import { RequirePermissions } from '../rbac/decorators/require-permissions.decorator';
import { TagQueryDto } from './dto/tag-query.dto';
import { TagResponseDto } from './dto/tag-response.dto';
import { UpdateTagsDto } from './dto/update-tags.dto';
import { TagsService } from './tags.service';

@ApiTags('Tags')
@ApiBearerAuth('access_token')
@Controller()
export class TagsController {
  constructor(private readonly tagsService: TagsService) {}

  @Get('organizations/:organizationId/tags')
  @RequirePermissions(['organization:tags.read'])
  @ApiOperation({ summary: 'List Organization Tags' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiResponse({
    status: 200,
    description: 'Ordered list of all organization tags',
    type: [TagResponseDto],
  })
  async findAll(
    @ActiveOrganization('organization') organization: Organization,
    @Query() query: TagQueryDto,
  ): Promise<TagResponseDto[]> {
    return this.tagsService.findAll(organization.id, query);
  }

  @Put('organizations/:organizationId/tags')
  @RequirePermissions(['organization:tags.manage'])
  @ApiOperation({
    summary: 'Update Organization Tags',
    description:
      'Bulk update all tags for the organization. Array index = display order. ' +
      'Tags with id are updated, without id are created, missing tags are deleted.',
  })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiResponse({
    status: 200,
    description: 'Updated ordered list of all organization tags',
    type: [TagResponseDto],
  })
  async update(
    @ActiveOrganization('organization') organization: Organization,
    @ActiveUser() activeUser: ActiveUserData,
    @Body() dto: UpdateTagsDto,
  ): Promise<TagResponseDto[]> {
    return this.tagsService.update(organization.id, activeUser.userId, dto);
  }
}
