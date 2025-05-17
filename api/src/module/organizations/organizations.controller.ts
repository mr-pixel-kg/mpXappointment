import {
  Controller,
  Post,
  Get,
  Patch,
  Delete,
  Body,
  Param,
  ParseUUIDPipe,
} from '@nestjs/common';
import { OrganizationsService } from './organizations.service';
import { CreateOrganizationDto } from './dto/create-organization.dto';
import { UpdateOrganizationDto } from './dto/update-organization.dto';
import { User } from '../users/entities/user.entity';
import { Auth, GetUser } from '@/module/auth/decorators/auth.decorator';
import { ApiTags, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { Paginate, Paginated, PaginateQuery } from 'nestjs-paginate';
import { Organization } from './entities/organization.entity';

@ApiTags('Organizations')
@Controller('organizations')
export class OrganizationsController {
  constructor(private readonly organizationsService: OrganizationsService) {}

  @Post()
  @Auth('User')
  @ApiOperation({ summary: 'Create a new organization' })
  async createOrganization(
    @Body() dto: CreateOrganizationDto,
    @GetUser() user: User,
  ) {
    return this.organizationsService.createOrganization(dto, user.id);
  }

  @Get()
  @Auth('User')
  @ApiOperation({ summary: "Get user's organizations" })
  async getUserOrganizations(@GetUser() user: User) {
    return this.organizationsService.getUserOrganizations(user.id);
  }

  @Get('all')
  @Auth('Admin')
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
  @Auth('User')
  @ApiOperation({ summary: 'Get organization details by ID' })
  async getOrganizationById(
    @Param('orgId', new ParseUUIDPipe()) orgId: string,
    @GetUser() user: User,
  ) {
    return this.organizationsService.getOrganizationById(orgId, user.id);
  }

  @Patch(':orgId')
  @Auth('User')
  @ApiOperation({ summary: 'Update organization details' })
  async updateOrganization(
    @Param('orgId', new ParseUUIDPipe()) orgId: string,
    @Body() dto: UpdateOrganizationDto,
    @GetUser() user: User,
  ) {
    return this.organizationsService.updateOrganization(orgId, dto, user.id);
  }

  @Delete(':orgId')
  @Auth('User')
  @ApiOperation({ summary: 'Delete an organization' })
  async deleteOrganization(
    @Param('orgId', new ParseUUIDPipe()) orgId: string,
    @GetUser() user: User,
  ) {
    return this.organizationsService.deleteOrganization(orgId, user.id);
  }
}
