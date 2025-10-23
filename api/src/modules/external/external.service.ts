import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Organization } from '@/modules/organizations/entities/organization.entity';
import { Calendar } from '@/modules/calendars/entities/calendar.entity';
import { TimeSegmentsService } from '@/modules/time-segments/time-segments.service';

@Injectable()
export class ExternalService {
  constructor(
    @InjectRepository(Organization)
    private readonly organizationRepository: Repository<Organization>,
    @InjectRepository(Calendar)
    private readonly calendarRepository: Repository<Calendar>,
    private readonly timeSegmentsService: TimeSegmentsService,
  ) {}
  async getOrganizationBySlug(slug: string): Promise<any> {
    const organization = await this.organizationRepository.findOne({
      where: { slug },
      relations: ['calendars', 'profilePicture', 'profilePicture.organization'],
    });
    if (!organization) {
      throw new NotFoundException('No such organization');
    }
    return {
      name: organization.name,
      color: organization.color,
      profilePicture: organization.profilePicture,
      description: organization.description,
    };
  }

  async idToSlug(
    calendarId: string,
    organizationId: string,
  ): Promise<{ calendarSlug: string; organizationSlug: string }> {
    const calendar = await this.calendarRepository.findOne({
      where: { id: calendarId },
      select: ['slug', 'id'],
    });

    if (!calendar) {
      throw new NotFoundException('Calendar not found');
    }

    const organization = await this.organizationRepository.findOne({
      where: { id: organizationId },
      select: ['slug', 'id'],
    });

    if (!organization) {
      throw new NotFoundException('Organization not found');
    }

    return {
      calendarSlug: calendar.slug,
      organizationSlug: organization.slug,
    };
  }

  async findCalendarBySlug(
    organizationSlug: string,
    calendarSlug: string,
  ): Promise<Calendar> {
    const calendar = await this.calendarRepository.findOne({
      where: {
        slug: calendarSlug,
        organization: {
          slug: organizationSlug,
        },
      },
      relations: [
        'contributors',
        'organization',
        'contributors.membership',
        'contributors.membership.user',
        'icon',
        'icon.calendar',
        'icon.calendar.organization',
        'form',
      ],
    });
    if (!calendar) {
      throw new NotFoundException(
        `Calendar "${calendarSlug}" not found in organization "${organizationSlug}"`,
      );
    }
    if (!calendar.isActive) {
      throw new ForbiddenException(
        'This calendar is currently deactivated and not accepting bookings',
      );
    }
    return calendar;
  }

  async getAvailableSlots(
    calendarId: string,
    from: string,
    to: string,
    slotSizeMinutes: number,
  ): Promise<{ start: Date; end: Date }[]> {
    return this.timeSegmentsService.getAvailableSlots(
      calendarId,
      from,
      to,
      slotSizeMinutes,
    );
  }
}
