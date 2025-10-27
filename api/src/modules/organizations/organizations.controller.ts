import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import {
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { OrganizationsService } from './organizations.service';
import { Auth } from '@/modules/auth/decorators/auth.decorator';
import { AuthType } from '@/modules/auth/enums/auth-type.enum';
import { ActiveUser } from '@/modules/auth/decorators/active-user.decorator';
import { User } from '@/modules/users/entities/user.entity';
import { CreateOrganizationDto } from './dto/create-organization.dto';
import { UpdateOrganizationDto } from './dto/update-organization.dto';
import { Paginate, PaginateQuery } from 'nestjs-paginate';
import { CurrentOrganization } from '@/modules/organizations/decorators/current-organization.decorator';
import { Organization } from '@/modules/organizations/entities/organization.entity';
import { RequiredMembershipRole } from '@/modules/memberships/decorators/membership-role.decorator';
import { MembershipRole } from '@/modules/memberships/enums/membership-role.enum';
import { ApiPaginationQuery } from '@/common/decorators/api-pagination-query.decorator';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';

@ApiTags('organizations')
@Controller('organizations')
@Auth(AuthType.Bearer)
export class OrganizationsController {
  constructor(private readonly organizationsService: OrganizationsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new organization' })
  async create(@ActiveUser() user: User, @Body() dto: CreateOrganizationDto) {
    return this.organizationsService.create(dto, user.id);
  }

  @Get()
  @ApiOperation({ summary: 'List my organizations' })
  @ApiPaginationQuery()
  async list(@Paginate() query: PaginateQuery, @ActiveUser() user: User) {
    return this.organizationsService.findAllForUser(user.id, query);
  }

  @Get(':organizationId')
  @ApiOperation({ summary: 'Get organization by ID' })
  @ApiParam({ name: 'organizationId', description: 'Organization UUID' })
  @RequiredMembershipRole(MembershipRole.MEMBER)
  get(@CurrentOrganization() org: Organization) {
    return org;
  }

  @Patch(':organizationId')
  @ApiOperation({ summary: 'Update organization' })
  @ApiParam({ name: 'organizationId', description: 'Organization UUID' })
  @RequiredMembershipRole(MembershipRole.ADMIN)
  async update(
    @ActiveUser() user: User,
    @CurrentOrganization() org: Organization,
    @Body() dto: UpdateOrganizationDto,
  ) {
    return this.organizationsService.updateOrganization(org.id, dto, user.id);
  }

  @Delete(':organizationId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequiredMembershipRole(MembershipRole.OWNER)
  @ApiOperation({ summary: 'Delete organization (owner only)' })
  @ApiParam({ name: 'organizationId', description: 'Organization UUID' })
  async delete(
    @ActiveUser() user: User,
    @Param('organizationId', ParseUUIDPipe) id: string,
  ): Promise<void> {
    await this.organizationsService.deleteOrganization(id, user.id);
  }
  @Get(':organizationId/pfp/:pfpId')
  @Auth(AuthType.None)
  @ApiOperation({ summary: 'Get organization profile picture' })
  async getOrganizationPfp(
    @Param('organizationId', ParseUUIDPipe) organizationId: string,
    @Param('pfpId', ParseUUIDPipe) pfpId: string,
    @Res() res: Response,
  ) {
    const pfp = await this.organizationsService.getOrganizationPfp(
      organizationId,
      pfpId,
    );

    const stream = await this.organizationsService.getProfilePictureStream(
      pfp.filePath,
    );

    res.setHeader('Content-Type', 'image/jpeg');
    res.setHeader('Cache-Control', 'public, max-age=86400');

    stream.on('error', (err) => {
      console.error('Stream error:', err);
      res.status(500).send('Error streaming file.');
    });

    stream.pipe(res);
  }

  @Auth(AuthType.Bearer)
  @Put(':organizationId/pfp')
  @UseInterceptors(FileInterceptor('file'))
  @RequiredMembershipRole(MembershipRole.ADMIN)
  @ApiOperation({ summary: 'Update organization profile picture' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
          description: 'Profile picture file',
        },
      },
    },
  })
  async uploadPfp(
    @Param('organizationId', ParseUUIDPipe) organizationId: string,
    @UploadedFile() file: Express.Multer.File,
    @ActiveUser() user: User,
  ) {
    return this.organizationsService.updateOrganizationPfp(
      organizationId,
      user.id,
      file,
    );
  }
}
