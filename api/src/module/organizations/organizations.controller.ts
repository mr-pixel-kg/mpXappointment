import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { Response } from 'express';
import { OrganizationsService } from './organizations.service';
import { CreateOrganizationDto } from './dto/create-organization.dto';
import { UpdateOrganizationDto } from './dto/update-organization.dto';
import { Role, User } from '../users/entities/user.entity';
import { Auth, GetUser } from '@/module/auth/decorators/auth.decorator';
import {
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { Paginate, Paginated, PaginateQuery } from 'nestjs-paginate';
import { Organization } from './entities/organization.entity';
import { Resource } from '@/module/auth/decorators/resource.decorator';
import { FileInterceptor } from '@nestjs/platform-express';
import sharp from 'sharp';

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
  async getMembershipsMe(@GetUser() user: User) {
    return this.organizationsService.getUsersMemberships(user);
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
  getOrganization(@Resource('organization') organization: Organization) {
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

  @Put(':orgId/pfp')
  @ApiOperation({
    summary: 'Update organization profile picture',
    description: 'Allows the organization to update its profile picture.',
  })
  @Auth(
    [Role.User],
    [{ type: 'organization', ownershipRequired: true, param: 'orgId' }],
  )
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary' },
      },
    },
  })
  @UseInterceptors(FileInterceptor('file'))
  async updateOrganizationProfilePicture(
    @GetUser() user: User,
    @Resource('organization') organization: Organization,
    @UploadedFile() file: Express.Multer.File,
  ): Promise<Organization | null> {
    if (!user || !file?.buffer) {
      throw new BadRequestException('User or file missing');
    }

    const orgId = organization.id;
    if (!orgId) {
      throw new BadRequestException('Organization not found');
    }

    const processedBuffer = await sharp(file.buffer)
      .resize({
        width: 500,
        height: 500,
        fit: sharp.fit.cover,
        position: sharp.strategy.entropy,
      })
      .jpeg()
      .toBuffer();
    return this.organizationsService.updateProfilePicture(
      orgId,
      processedBuffer,
    );
  }

  @Get('/pfp/:id')
  @ApiOperation({
    summary: 'Get organization profile picture',
    description: 'Fetches the profile picture of an organization by ID.',
  })
  async getOrganizationProfilePicture(
    @Param('id') id: string,
    @Res() res: Response,
  ) {
    const pfp = await this.organizationsService.getOrgPfpById(id);

    if (!pfp) {
      return res.status(404).json({ message: 'Profile picture not found' });
    }

    res.set({
      'Content-Type': 'image/jpeg',
      'Cache-Control': 'public, max-age=31536000, immutable',
      'Content-Disposition': `inline; filename="${id}.jpeg"`,
      'Accept-Ranges': 'bytes',
    });

    return res.send(pfp);
  }
}
