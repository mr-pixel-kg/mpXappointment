import {
    BadRequestException,
    Controller,
    Get,
    InternalServerErrorException,
    NotFoundException,
    Param,
    Query
} from '@nestjs/common';
import {ApiOperation, ApiParam, ApiQuery} from "@nestjs/swagger";
import {Organization} from "@/modules/organizations/entities/organization.entity";
import {ExternalService} from "@/modules/external/external.service";
import {Auth} from "@/modules/auth/decorators/auth.decorator";
import {AuthType} from "@/modules/auth/enums/auth-type.enum";
import {Calendar} from "@/modules/calendars/entities/calendar.entity";
import {TimeSegmentsService} from "@/modules/time-segments/time-segments.service";
import { ExternalCalendarDto } from './dto/external-calendar.dto';
import { TimeSlotDto } from './dto/time-slot.dto';

@Controller('external')
@Auth(AuthType.None)
export class ExternalController {
    constructor(
        private readonly externalService: ExternalService,
        private readonly timeSegmentsService: TimeSegmentsService
    ) {}

    @Get('organization/:organizationSlug')
    @ApiOperation({ summary: 'Get organization by slug for external booking' })
    @ApiParam({ name: 'organizationSlug', description: 'Organization slug identifier' })
    async getOrganization(@Param('organizationSlug') organizationSlug: string): Promise<Organization> {
        return await this.externalService.getOrganizationBySlug(organizationSlug);
    }

    @Get('calendar/:calendarSlug')
    @ApiOperation({ summary: 'Get calendar by slug for external booking' })
    @ApiParam({ name: 'calendarSlug', description: 'Calendar slug identifier' })
    async getCalendar(@Param('calendarSlug') calendarSlug: string): Promise<ExternalCalendarDto> {
        const calendar = await this.externalService.findCalendarBySlug(calendarSlug);
        return {
            id: calendar.id,
            name: calendar.name,
            slug: calendar.slug,
            description: calendar.description,
            icon: calendar.icon,
            formSteps: calendar.formSteps,
        };
    }

    @Get('id-to-slug')
    async getIdToSlug(
        @Query('calendarId') calendarId: string,
        @Query('organizationId') organizationId: string
    ) {
        if (!calendarId || !organizationId) {
            throw new BadRequestException('calendarId and organizationId are required');
        }

        return this.externalService.idToSlug(calendarId, organizationId);
    }



    @Get('calendar/:calendarSlug/slots')
    @ApiOperation({ summary: 'Get available time slots for a calendar' })
    @ApiParam({
        name: 'calendarSlug',
        type: 'string',
        required: true,
        description: 'Calendar SLUG',
        example: 'mycalendar',
    })
    @ApiQuery({
        name: 'from',
        type: 'string',
        required: true,
        description: 'Start datetime (ISO format)',
        example: new Date(Date.now()).toISOString(),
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
    async getAvailableSlots(
        @Param('calendarSlug') calendarSlug: string,
        @Query('from') from: string,
        @Query('to') to: string,
        @Query('slotSize') slotSize?: string,
    ): Promise<TimeSlotDto[]> {
        const slotSizeMinutes = slotSize ? parseInt(slotSize, 10) : 30;

        const calendar = await this.externalService.findCalendarBySlug(
            calendarSlug,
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
            calendar.id,
            from,
            to,
            slotSizeMinutes,
        );
    }

}
