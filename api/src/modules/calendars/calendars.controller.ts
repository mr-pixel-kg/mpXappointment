import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import {
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { CalendarsService } from './calendars.service';
import { CreateCalendarDto } from './dto/create-calendar.dto';
import { UpdateCalendarDto } from './dto/update-calendar.dto';
import { Calendar } from './entities/calendar.entity';
import { Auth } from '@/modules/auth/decorators/auth.decorator';
import { AuthType } from '@/modules/auth/enums/auth-type.enum';
import { ApiPaginationQuery } from '@/common/decorators/api-pagination-query.decorator';
import { RequiredMembershipRole } from '@/modules/memberships/decorators/membership-role.decorator';
import { MembershipRole } from '@/modules/memberships/enums/membership-role.enum';
import { CurrentOrganization } from '@/modules/organizations/decorators/current-organization.decorator';
import { Organization } from '@/modules/organizations/entities/organization.entity';
import { Paginate, Paginated, PaginateQuery } from 'nestjs-paginate';
import { CurrentMembership } from '@/modules/memberships/decorators/current-membership.decorator';
import { Membership } from '@/modules/memberships/entities/membership.entity';
import { TimeSegmentsService } from '@/modules/time-segments/time-segments.service';
import {
  Contributor,
  ContributorRole,
} from '@/modules/calendars/entities/contributor.entity';
import { FileInterceptor } from '@nestjs/platform-express';
import { ActiveUser } from '@/modules/auth/decorators/active-user.decorator';
import { User } from '@/modules/users/entities/user.entity';
import { Response } from 'express';
import { CurrentCalendar } from '@/modules/calendars/decorators/current-calendar.decorator';
import { RequireContributorRole } from '@/modules/calendars/decorators/contributor-role.decorator';
import { CurrentContributor } from '@/modules/calendars/decorators/current-contributor.decorator';
import {UpdateFormSchemaDto} from "@/modules/calendars/dto/update-form-steps";

@ApiTags('Calendars')
@Controller()
@Auth(AuthType.Bearer)
export class CalendarsController {
  constructor(
    private readonly calendarsService: CalendarsService,
    private readonly timeSegmentsService: TimeSegmentsService,
  ) {}
  @Auth(AuthType.None)
  @Get('organizations/:organizationId/calendars/tags')
  @RequiredMembershipRole(MembershipRole.MEMBER)
  async getAllTagsForOrganization(
    @CurrentOrganization() organization: Organization,
  ): Promise<string[]> {
    return this.calendarsService.getAllTagsForOrganization(organization.id);
  }

  @Post('/organizations/:organizationId/calendars/:calendarId/contributors')
  @ApiOperation({ summary: 'Add a contributor to a calendar' })
  @RequireContributorRole(ContributorRole.MANAGER)
  @RequiredMembershipRole(MembershipRole.MEMBER)
  async addContributor(
    @Param('calendarId', ParseUUIDPipe) calendarId: string,
    @Body('role') role: ContributorRole,
    @Body('membershipId', ParseUUIDPipe) membershipId: string,
    @CurrentContributor() invitee: Contributor,
  ): Promise<Contributor> {
    return this.calendarsService.addContributor(
      calendarId,
      membershipId,
      role,
      invitee,
    );
  }

  @Auth(AuthType.Bearer)
  @Post('/organizations/:organizationId/calendars')
  @ApiParam({
    name: 'organizationId',
    type: 'string',
    format: 'uuid',
    description: 'Organization UUID',
    required: true,
  })
  @ApiOperation({ summary: 'Create a new calendar' })
  @RequiredMembershipRole(MembershipRole.MEMBER)
  async create(
    @Body() createCalendarDto: CreateCalendarDto,
    @Param('organizationId', ParseUUIDPipe) organizationId: string,
    @CurrentMembership() membership: Membership,
  ): Promise<Calendar> {
    return this.calendarsService.create(
      createCalendarDto,
      organizationId,
      membership,
    );
  }

  @Get('/organizations/:organizationId/calendars/:calendarId/icons/:iconId')
  @Auth(AuthType.None)
  @ApiOperation({ summary: 'Get calendar icon' })
  async getCalendarIcon(
    @Param('organizationId', ParseUUIDPipe) organizationId: string,
    @Param('calendarId', ParseUUIDPipe) calendarId: string,
    @Param('iconId', ParseUUIDPipe) iconId: string,
    @Res() res: Response,
  ) {
    const icon = await this.calendarsService.getCalendarIcon(
      organizationId,
      calendarId,
      iconId,
    );

    const stream = await this.calendarsService.getCalendarIconStream(
      icon.filePath,
    );

    res.setHeader('Content-Type', icon.mimeType || 'image/jpeg');
    res.setHeader('Cache-Control', 'public, max-age=86400');

    stream.on('error', (err) => {
      console.error('Stream error:', err);
      res.status(500).send('Error streaming file.');
    });

    stream.pipe(res);
  }
  @Get('/organizations/:organizationId/calendars')
  @ApiOperation({ summary: 'Get all calendars for the current organization' })
  @ApiPaginationQuery()
  @ApiParam({
    name: 'organizationId',
    type: 'string',
    format: 'uuid',
    description: 'Organization UUID',
    required: true,
  })
  @RequiredMembershipRole(MembershipRole.MEMBER)
  async findAll(
      @Paginate() query: PaginateQuery,
      @CurrentOrganization() organization: Organization,
      @CurrentMembership() membership: Membership,
  ): Promise<Paginated<Calendar>> {
    return this.calendarsService.findAll(query, organization, membership);
  }

  @Get('/organizations/:organizationId/calendars/:calendarId')
  @ApiOperation({ summary: 'Get calendar by ID' })
  @ApiParam({ name: 'calendarId', description: 'Calendar UUID' })
  @RequiredMembershipRole(MembershipRole.MEMBER)
  get(@CurrentCalendar() calendar: Calendar) {
    return calendar;
  }

  @Patch('/organizations/:organizationId/calendars/:calendarId')
  @RequiredMembershipRole(MembershipRole.MEMBER)
  @ApiParam({
    name: 'organizationId',
    type: 'string',
    format: 'uuid',
    description: 'Organization UUID',
    required: true,
  })
  async update(
    @Param('calendarId', ParseUUIDPipe) calendarId: string,
    @CurrentOrganization() organization: Organization,
    @Body() updateCalendarDto: UpdateCalendarDto,
  ): Promise<Calendar> {
    return this.calendarsService.update(
      calendarId,
      updateCalendarDto,
      organization,
    );
  }

  @Patch('/organizations/:organizationId/calendars/:calendarId/schema')
  @RequiredMembershipRole(MembershipRole.MEMBER)
  @ApiParam({
    name: 'organizationId',
    type: 'string',
    format: 'uuid',
    description: 'Organization UUID',
    required: true,
  })
  @ApiParam({
    name: 'calendarId',
    type: 'string',
    format: 'uuid',
    description: 'Calendar UUID',
    required: true,
  })
  async updateFormSchema(
      @Param('calendarId', ParseUUIDPipe) calendarId: string,
      @CurrentOrganization() organization: Organization,
      @Body() dto: UpdateFormSchemaDto,
  ): Promise<Calendar> {
    return this.calendarsService.updateFormSteps(calendarId, dto, organization);
  }

  @Delete('/organizations/:organizationId/calendars/:calendarId')
  @ApiOperation({ summary: 'Delete a calendar' })
  @ApiParam({
    name: 'organizationId',
    type: 'string',
    format: 'uuid',
    description: 'Organization UUID',
    required: true,
  })
  @RequiredMembershipRole(MembershipRole.MEMBER)
  async remove(
    @Param('calendarId', ParseUUIDPipe) calendarId: string,
    @CurrentOrganization() organization: Organization,
  ): Promise<{ message: string }> {
    await this.calendarsService.remove(calendarId, organization);
    return { message: 'Calendar deleted successfully' };
  }

  @Get('/:organizationId/calendars/:calendarId/available-slots')
  @ApiOperation({ summary: 'Get available time slots for a calendar' })
  @ApiParam({
    name: 'calendarId',
    type: 'string',
    format: 'uuid',
    required: true,
    description: 'Calendar UUID',
    example: '0bdfbd0a-5ac6-4c21-8aaf-7ddadf1a7a9c',
  })
  @ApiQuery({
    name: 'from',
    type: 'string',
    required: true,
    description: 'Start datetime (ISO format)',
    example: new Date(Date.now()).toISOString(),
  })
  @ApiParam({
    name: 'organizationId',
    type: 'string',
    format: 'uuid',
    description: 'Organization UUID',
    required: true,
  })
  @ApiQuery({
    name: 'to',
    type: 'string',
    required: true,
    description: 'End datetime (ISO format)',
    example: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
  })
  @ApiQuery({
    name: 'slotSize',
    type: 'number',
    required: false,
    description: 'Slot size in minutes (must match calendar allowed values)',
    example: 30,
  })
  @Auth(AuthType.None)
  async getAvailableSlots(
    @Param('calendarId', ParseUUIDPipe) calendarId: string,
    @Query('from') from: string,
    @Query('to') to: string,
    @Query('slotSize') slotSize: string,
    @CurrentOrganization() organization: Organization,
  ) {
    const slotSizeMinutes = slotSize ? parseInt(slotSize, 10) : 30;

    const calendar = await this.calendarsService.findOne(
      calendarId,
      organization,
    );

    if (
      calendar.allowedSlotSizes &&
      !calendar.allowedSlotSizes.includes(slotSizeMinutes)
    ) {
      throw new BadRequestException(
        `Slot size ${slotSizeMinutes} is not allowed for this calendar. Allowed: [${calendar.allowedSlotSizes.join(', ')}]`,
      );
    }

    return this.timeSegmentsService.getAvailableSlots(
      calendarId,
      from,
      to,
      slotSizeMinutes,
    );
  }

  @Patch(
    '/organizations/:organizationId/calendars/:calendarId/contributors/:membershipId',
  )
  @ApiOperation({ summary: 'Update a contributor role' })
  @RequiredMembershipRole(MembershipRole.MEMBER)
  async updateContributor(
    @Param('calendarId', ParseUUIDPipe) calendarId: string,
    @Param('membershipId', ParseUUIDPipe) targetMembershipId: string,
    @CurrentMembership() membership: Membership,
    @Body('role') role: ContributorRole,
  ): Promise<Contributor> {
    return this.calendarsService.updateContributorRole(
      calendarId,
      targetMembershipId,
      membership,
      role,
    );
  }

  @Delete(
    '/organizations/:organizationId/calendars/:calendarId/contributors/:membershipId',
  )
  @ApiOperation({ summary: 'Remove a contributor from a calendar' })
  @RequiredMembershipRole(MembershipRole.MEMBER)
  async removeContributor(
    @Param('calendarId', ParseUUIDPipe) calendarId: string,
    @Param('membershipId', ParseUUIDPipe) targetMembershipId: string,
    @CurrentMembership() membership: Membership,
  ): Promise<void> {
    return this.calendarsService.removeContributor(
      calendarId,
      targetMembershipId,
      membership,
    );
  }

  @Put('/organizations/:organizationId/calendars/:calendarId/icon')
  @Auth(AuthType.Bearer)
  @UseInterceptors(FileInterceptor('file'))
  @ApiOperation({ summary: 'Update calendar icon' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
          description: 'Calendar icon file',
        },
      },
    },
  })
  async uploadCalendarIcon(
    @Param('organizationId', ParseUUIDPipe) organizationId: string,
    @Param('calendarId', ParseUUIDPipe) calendarId: string,
    @UploadedFile() file: Express.Multer.File,
    @ActiveUser() user: User,
  ) {
    return this.calendarsService.updateCalendarIcon(
      organizationId,
      calendarId,
      user.id,
      file,
    );
  }
}
