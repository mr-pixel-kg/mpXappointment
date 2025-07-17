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

@Controller('external')
@Auth(AuthType.None)
export class ExternalController {
    constructor(
        private readonly externalService: ExternalService,
        private readonly timeSegmentsService: TimeSegmentsService
    ) {}

    @Get('organization/:organizationSlug')
    @ApiOperation({ summary: 'Get organization by Slug for external use anonymous' })
    @ApiParam({ name: 'organizationSlug', description: 'Organization Slug' })
    async getOrganization(@Param('organizationSlug') organizationSlug: string): Promise<any> {
        try {
            return await this.externalService.getOrganizationBySlug(organizationSlug);
        } catch (error) {
            console.error(error);
            if (error instanceof NotFoundException) throw error;
            throw new InternalServerErrorException('Failed to fetch organization');
        }
    }

    @Get('calendar/:calendarSlug')
    @ApiOperation({ summary: 'Get calendar by Slug for external use anonymous' })
    @ApiParam({ name: 'calendarSlug', description: 'Calendar Slug' })
    async getCalendar(@Param('calendarSlug') calendarSlug: string): Promise<any> {
        try {
            const calendar = await this.externalService.findCalendarBySlug(calendarSlug);
            return {
                id: calendar.id,
                name: calendar.name,
                slug: calendar.slug,
                description: calendar.description,
                icon: calendar.icon,
                formSteps: calendar.formSteps,
            };
        } catch (error) {
            if (error instanceof NotFoundException) throw error;
            throw new InternalServerErrorException('Failed to fetch calendar');
        }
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
        @Query('slotSize') slotSize: string,
    ) {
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
