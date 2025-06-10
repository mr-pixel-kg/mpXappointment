import {
  BadRequestException,
  Body, ConflictException,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { CalendarsService } from '@/module/calendars/calendars.service';
import { CreateCalendarDto } from './dto/create-calendar.dto';
import { UpdateCalendarDto } from './dto/update-calendar.dto';
import { ApiBody, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Role, User } from '@/module/users/entities/user.entity';
import { Auth, GetUser } from '@/module/auth/decorators/auth.decorator';
import { Resource } from '@/module/auth/decorators/resource.decorator';
import { Organization } from '@/module/organizations/entities/organization.entity';
import { Calendar } from '@/module/calendars/entities/calendar.entity';
import { TimeSegmentsService } from '@/module/time-segments/time-segments.service';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import {CalendarAccessLevel} from "@/module/calendars/entities/calendar-access.entity";

@ApiTags('Calendars')
@Controller('organizations/:orgId/calendars')
export class CalendarsController {
  constructor(
    private readonly calendarService: CalendarsService,
    private readonly timeSegmentsService: TimeSegmentsService,
  ) {}

  @ApiOperation({ summary: 'Create a calendar for an organization' })
  @Auth(
    [Role.User],
    [{ param: 'orgId', type: 'organization', membershipRequired: true }],
  )
  @Post()
  async create(
    @Resource('organization') organization: Organization,
    @Body() createCalendarDto: CreateCalendarDto,
    @GetUser() user: User,
  ) {
    return this.calendarService.createCalendar(
      organization.id,
      user,
      createCalendarDto,
    );
  }

  @ApiOperation({ summary: 'Get all calendars for an organization' })
  @Auth(
    [Role.User],
    [{ param: 'orgId', type: 'organization', membershipRequired: true }],
  )
  @Get()
  async findAll(
    @Resource('organization') organization: Organization,
    @GetUser() user: User,
  ) {
    return this.calendarService.getCalendars(organization, user);
  }

  @ApiOperation({ summary: 'Get calendar by Id' })
  @Auth(
    [Role.User],
    [
      { param: 'orgId', type: 'organization', membershipRequired: true },
      { param: 'calendarId', type: 'calendar' },
    ],
  )
  @Get(':calendarId')
  async findById(
    @Resource('organization') organization: Organization,
    @Resource('calendar') calendar: Calendar,
  ) {
    return this.calendarService.getCalendarById(organization.id, calendar.id);
  }

  @ApiOperation({ summary: 'Update a calendar' })
  @Auth(
    [Role.User],
    [
      { param: 'orgId', type: 'organization', membershipRequired: true },
      { param: 'calendarId', type: 'calendar' },
    ],
  )
  @Patch(':calendarId')
  async update(
    @Resource('organization') organization: Organization,
    @Resource('calendar') calendar: Calendar,
    @Body() updateCalendarDto: UpdateCalendarDto,
  ) {
    return this.calendarService.updateCalendar(
      organization.id,
      calendar.id,
      updateCalendarDto,
    );
  }

  @Get(':calendarId/slots')
  @Auth(
    [],
    [
      { param: 'orgId', type: 'organization' },
      { param: 'calendarId', type: 'calendar' },
    ],
  )
  async getDiscreteSlots(
    @Param('calendarId') calendarId: string,
    @Param('orgId') orgId: string,
    @Query('start') startStr: string,
    @Query('end') endStr: string,
    @Query('slotDuration') slotDurationStr: string,
  ) {
    if (!startStr || !endStr) {
      throw new BadRequestException(
        'start and end query parameters are required and must be ISO date strings',
      );
    }

    const start = new Date(startStr);
    const end = new Date(endStr);

    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      throw new BadRequestException('Invalid start or end date format');
    }

    const slotDuration = parseInt(slotDurationStr, 10);
    if (isNaN(slotDuration) || slotDuration <= 0) {
      throw new BadRequestException('Invalid slotDuration query parameter');
    }

    return await this.timeSegmentsService.generateDiscreteSlots(
      orgId,
      calendarId,
      start,
      end,
      slotDuration,
    );
  }

  @ApiOperation({ summary: 'Delete a calendar' })
  @Auth(
    [Role.User],
    [
      { param: 'orgId', type: 'organization', membershipRequired: true },
      { param: 'calendarId', type: 'calendar' },
    ],
  )
  @Delete(':calendarId')
  async remove(
    @Resource('organization') organization: Organization,
    @Resource('calendar') calendar: Calendar,
    @GetUser() user: User,
  ) {
    await this.calendarService.deleteCalendar(
      organization.id,
      calendar.id,
      user.id,
    );
    return { message: 'Calendar deleted' };
  }

  @Put(':calendarId/pfp')
  @ApiOperation({
    summary: 'Update calendar profile picture',
    description: 'Upload or update the profile picture for a calendar.',
  })
  @Auth(
    [Role.User],
    [
      { type: 'calendar', param: 'calendarId' },
      { type: 'organization', param: 'orgId', membershipRequired: true },
    ],
  )
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
          description: 'Image file (JPEG, PNG, WebP). Max 5MB.',
        },
      },
      required: ['file'],
    },
  })
  @UseInterceptors(
    FileInterceptor('file', {
      limits: {
        fileSize: 5 * 1024 * 1024,
        files: 1,
      },
      fileFilter: (req, file, cb) => {
        if (!file.mimetype.match(/^image\/(jpeg|png|webp)$/)) {
          return cb(
            new BadRequestException(
              'Only JPEG, PNG, and WebP images are allowed',
            ),
            false,
          );
        }
        cb(null, true);
      },
    }),
  )
  async updateCalendarProfilePicture(
    @GetUser() user: User,
    @Resource('calendar') calendar: Calendar,
    @UploadedFile() file: Express.Multer.File,
  ): Promise<Calendar | null> {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }

    return await this.calendarService.updateCalendarProfilePicture(
      calendar.id,
      file,
    );
  }

  @Get(':calendarId/pfp/:pfpId')
  @ApiOperation({
    summary: 'Get calendar profile picture',
    description: 'Retrieve the profile picture for a calendar.',
  })
  async getCalendarProfilePicture(
    @Param('pfpId') pfpId: string,
    @Param('orgId') orgId: string,
    @Param('calendarId') calendarId: string,
    @Res() res: Response,
  ) {
    const pfpData = await this.calendarService.getCalendarProfilePicture(
      orgId,
      calendarId,
      pfpId,
    );
    if (!pfpData) {
      throw new NotFoundException('Profile picture not found');
    }

    res.set({
      'Content-Type': pfpData.mimeType,
      'Content-Length': pfpData.size.toString(),
      'Cache-Control': 'public, max-age=86400',
      ETag: `"${calendarId}-${pfpData.createdAt.getTime()}"`,
      'Last-Modified': pfpData.createdAt.toUTCString(),
    });

    return res.send(pfpData.data);
  }



  @Post(':calendarId/access/:userId')
  @ApiOperation({ summary: 'Grant calendar access to a member' })
  @Auth(
      [Role.User],
      [
        { param: 'orgId', type: 'organization', membershipRequired: true },
        { param: 'calendarId', type: 'calendar' },
      ],
  )
  async grantAccess(
      @Resource('calendar') calendar: Calendar,
      @Resource('organization') organization: Organization,
      @Param('userId') userId: string,
      @Body('accessLevel') accessLevel: CalendarAccessLevel,
  ) {
    return this.calendarService.grantCalendarAccess(
        organization,
        calendar,
        userId,
        accessLevel,
    );
  }

  @Delete(':calendarId/access/:memberId')
  @ApiOperation({ summary: 'Revoke calendar access from a member' })
  @Auth(
      [Role.User],
      [
        { param: 'orgId', type: 'organization', membershipRequired: true },
        { param: 'calendarId', type: 'calendar' },
      ],
  )
  async revokeAccess(
      @Resource('calendar') calendar: Calendar,
      @Resource('organization') organization: Organization,
      @Param('userId') userId: string,
  ) {
    return this.calendarService.revokeCalendarAccess(organization, calendar, userId);
  }

  @Patch(':calendarId/access/:userId')
  @ApiOperation({ summary: 'Edit calendar access for a member' })
  @Auth(
      [Role.User],
      [
        { param: 'orgId', type: 'organization', membershipRequired: true },
        { param: 'calendarId', type: 'calendar' },
      ],
  )
  async editAccess(
      @Resource('calendar') calendar: Calendar,
      @Resource('organization') organization: Organization,
      @Param('userId') userId: string,
      @Body('accessLevel') accessLevel: CalendarAccessLevel,
  ) {
    return this.calendarService.editCalendarAccess(
        organization,
        calendar,
        userId,
        accessLevel,
    );
  }
}
