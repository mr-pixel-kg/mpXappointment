import {
  Body,
  Controller,
  Delete,
  FileTypeValidator,
  ForbiddenException,
  forwardRef,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  MaxFileSizeValidator,
  ParseFilePipe,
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

import { ActiveOrganization } from '../../common/decorators/active-organization.decorator';
import { OrganizationRole } from '../../common/enums/organization-role.enum';
import { ActiveUser } from '../auth/decorators/active-user.decorator';
import type { ActiveUserData } from '../auth/interfaces/active-user.interface';
import { Membership } from '../memberships/entities/membership.entity';
import { MembershipsService } from '../memberships/memberships.service';
import { RequirePermissions } from '../rbac/decorators/require-permissions.decorator';
import { CreateOrganizationDto } from './dto/create-organization.dto';
import { OrganizationQueryDto } from './dto/organization-query.dto';
import { OrganizationResponseDto } from './dto/organization-response.dto';
import { PaginatedOrganizationResponseDto } from './dto/paginated-organization-response.dto';
import { UpdateOrganizationDto } from './dto/update-organization.dto';
import { Organization } from './entities/organization.entity';
import { OrganizationsService } from './organizations.service';

const LOGO_MAX_SIZE = 5 * 1024 * 1024;
const LOGO_ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

@ApiTags('Organizations')
@ApiBearerAuth('access_token')
@Controller('organizations')
export class OrganizationsController {
  constructor(
    private readonly organizationsService: OrganizationsService,
    @Inject(forwardRef(() => MembershipsService))
    private readonly membershipsService: MembershipsService,
  ) {}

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

  @Get()
  @ApiOperation({ summary: 'List My Organizations' })
  @ApiResponse({
    status: 200,
    description: 'Paginated list of user organizations with roles',
    type: PaginatedOrganizationResponseDto,
  })
  async findAll(
    @ActiveUser() activeUser: ActiveUserData,
    @Query() query: OrganizationQueryDto,
  ): Promise<PaginatedOrganizationResponseDto> {
    return this.organizationsService.findUserOrganizationsPaginated(activeUser.userId, query);
  }

  @Get(':id')
  @RequirePermissions(['organization:org.read'])
  @ApiOperation({ summary: 'Get Organization' })
  @ApiParam({ name: 'id', description: 'Organization ID', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'Organization details', type: OrganizationResponseDto })
  @ApiResponse({ status: 403, description: 'Not a member' })
  @ApiResponse({ status: 404, description: 'Organization not found' })
  findOne(@ActiveOrganization('organization') organization: Organization): OrganizationResponseDto {
    return organization;
  }

  @Patch(':id')
  @RequirePermissions(['organization:org.update'])
  @ApiOperation({ summary: 'Update Organization' })
  @ApiParam({ name: 'id', description: 'Organization ID', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'Organization updated', type: OrganizationResponseDto })
  @ApiResponse({
    status: 403,
    description: 'Insufficient permissions or not owner for ownership transfer',
  })
  @ApiResponse({ status: 404, description: 'Target user not a member (for ownership transfer)' })
  @ApiResponse({ status: 409, description: 'Slug already exists' })
  async update(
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
        membership.userId,
        dto.ownerId,
      );
    }
    return this.organizationsService.update(organization.id, dto);
  }

  @Delete(':id')
  @RequirePermissions(['organization:org.delete'])
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete Organization' })
  @ApiParam({ name: 'id', description: 'Organization ID', format: 'uuid' })
  @ApiResponse({ status: 204, description: 'Organization deleted' })
  @ApiResponse({ status: 403, description: 'Only owner can delete' })
  async delete(@ActiveOrganization('organization') organization: Organization): Promise<void> {
    await this.organizationsService.delete(organization.id);
  }

  @Patch(':id/logo')
  @RequirePermissions(['organization:org.update'])
  @UseInterceptors(FileInterceptor('file'))
  @ApiOperation({ summary: 'Upload Organization Logo' })
  @ApiParam({ name: 'id', description: 'Organization ID', format: 'uuid' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: {
        file: {
          type: 'string',
          format: 'binary',
          description: `Logo image (max ${LOGO_MAX_SIZE / (1024 * 1024)}MB, allowed: ${LOGO_ALLOWED_MIME_TYPES.join(', ')})`,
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
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: LOGO_MAX_SIZE }),
          new FileTypeValidator({ fileType: /^image\/(jpeg|png|webp|gif)$/ }),
        ],
      }),
    )
    file: Express.Multer.File,
  ): Promise<OrganizationResponseDto> {
    return this.organizationsService.uploadLogo(organization.id, file);
  }

  @Delete(':id/logo')
  @RequirePermissions(['organization:org.update'])
  @ApiOperation({ summary: 'Delete Organization Logo' })
  @ApiParam({ name: 'id', description: 'Organization ID', format: 'uuid' })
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
}
