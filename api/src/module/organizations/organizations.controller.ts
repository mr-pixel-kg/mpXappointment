import { Body, Controller, Delete, Get, Patch, Post } from '@nestjs/common';
import { OrganizationsService } from './organizations.service';
import { CreateOrganizationDto } from './dto/create-organization.dto';
import { UpdateOrganizationDto } from './dto/update-organization.dto';
import { Role, User } from '../users/entities/user.entity';
import { Auth, GetUser } from '@/module/auth/decorators/auth.decorator';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Paginate, Paginated, PaginateQuery } from 'nestjs-paginate';
import { Organization } from './entities/organization.entity';
import { Resource } from '@/module/auth/decorators/resource.decorator';

@ApiTags('Organizations')
@Controller('organizations')
export class OrganizationsController {
  constructor(private readonly organizationsService: OrganizationsService) {}

  @Post()
  @Auth([Role.User])
  @ApiOperation({ summary: 'Create a new organization' })
  async createOrganization(
    @Body() dto: CreateOrganizationDto,
    @GetUser() user: User,
  ) {
    return this.organizationsService.createOrganization(dto, user);
  }

  @Get()
  @Auth([Role.User])
  @ApiOperation({ summary: "Get user's organizations" })
  async getUserOrganizations(@GetUser() user: User) {
    return this.organizationsService.getUserOrganizations(user);
  }

  @Get('all')
  @Auth([Role.Admin])
  @ApiOperation({ summary: 'Get all organizations' })
  @ApiQuery({
    name: 'search',
    required: false,
    description: 'Search by name',
  })
  @ApiQuery({
    name: 'sortBy',
    required: false,
    example: 'createdAt:DESC',
    description:
      'Sort results by field in the format "Field:Direction" (e.g., "createdAt:DESC", "name:ASC").',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    description: 'The number of results per page.',
    type: Number,
    example: 10,
  })
  @ApiQuery({
    name: 'page',
    required: false,
    description: 'The page number for pagination',
    type: Number,
    example: 1,
  })
  async getAllOrganizations(
    @Paginate() query: PaginateQuery,
  ): Promise<Paginated<Organization>> {
    return this.organizationsService.findAllOrganizations(query);
  }

  @Get(':orgId')
  @Auth(
    [Role.User],
    [{ param: 'orgId', type: 'organization', membershipRequired: true }],
  )
  @ApiOperation({ summary: 'Get organization details by ID' })
  getOrganization(
    @Resource('organization') organization: Organization,
    @GetUser() user: User,
  ) {
    return this.organizationsService.getOrganization(organization);
  }

  @Patch(':orgId')
  @Auth(
    [Role.User],
    [{ param: 'orgId', type: 'organization', ownershipRequired: true }],
  )
  @ApiOperation({ summary: 'Update organization details' })
  async updateOrganization(
    @Resource('organization') organization: Organization,
    @Body() dto: UpdateOrganizationDto,
  ) {
    return this.organizationsService.updateOrganization(organization, dto);
  }

  @Delete(':orgId')
  @Auth(
    [Role.User],
    [{ param: 'orgId', type: 'organization', ownershipRequired: true }],
  )
  @ApiOperation({ summary: 'Delete an organization' })
  async deleteOrganization(
    @Resource('organization') organization: Organization,
  ) {
    return this.organizationsService.deleteOrganization(organization);
  }
}
