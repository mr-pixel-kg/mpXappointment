import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Calendar } from './entities/calendar.entity';
import { Organization } from '@/module/organizations/entities/organization.entity';
import { UpdateCalendarDto } from '@/module/calendars/dto/update-calendar.dto';
import { User } from '@/module/users/entities/user.entity';

@Injectable()
export class CalendarsService {
  constructor(
    @InjectRepository(Calendar)
    private calendarRepository: Repository<Calendar>,
    @InjectRepository(Organization)
    private organizationRepository: Repository<Organization>,
  ) {}

  async createCalendar(organizationId: string, user: User, name: string) {
    const organization = await this.organizationRepository.findOne({
      where: { id: organizationId },
      relations: ['members', 'members.user'],
    });

    if (!organization) throw new NotFoundException('Organization not found');
    if (!organization.canCreateCalendar())
      throw new ForbiddenException('Calendar limit reached');

    const userOrg = organization.members.find(
      (member) => member.user.id === user.id,
    );

    if (!userOrg)
      throw new ForbiddenException('User is not a member of organization');

    const newCalendar = this.calendarRepository.create({
      name,
      organization,
      createdBy: userOrg,
    });

    const savedCalendar = await this.calendarRepository.save(newCalendar);

    return await this.calendarRepository.findOne({
      where: { id: savedCalendar.id },
    });
  }

  async getCalendars(organization: Organization) {
    return await this.calendarRepository.find({
      where: { organization: { id: organization.id } },
    });
  }
  async findById(id: string): Promise<Calendar | null> {
    return this.calendarRepository.findOne({ where: { id } });
  }

  async getCalendarById(orgId: string, calendarId: string) {
    const calendar = await this.calendarRepository.findOne({
      where: {
        id: calendarId,
        organization: { id: orgId },
      },
      relations: ['organization', 'createdBy', 'createdBy.user'],
    });

    if (!calendar) {
      throw new NotFoundException(
        'Calendar not found for the given organization',
      );
    }

    return calendar;
  }

  async updateCalendar(
    orgId: string,
    calendarId: string,
    updateCalendarDto: UpdateCalendarDto,
  ) {
    const calendar = await this.calendarRepository.findOne({
      where: { id: calendarId, organization: { id: orgId } },
    });
    if (!calendar) {
      throw new NotFoundException(
        'Calendar not found for the given organization',
      );
    }

    await this.calendarRepository.update(calendarId, updateCalendarDto);

    return this.calendarRepository.findOne({ where: { id: calendarId } });
  }

  async deleteCalendar(orgId: string, calendarId: string, userId: string) {
    const isAdmin = await this.organizationRepository.findOne({
      where: {
        id: orgId,
        members: {
          user: { id: userId },
          role: 'admin',
        },
      },
    });

    if (!isAdmin) {
      throw new ForbiddenException(
        'User does not have permission to delete the calendar',
      );
    }
    const calendar = await this.calendarRepository.findOne({
      where: {
        id: calendarId,
        organization: { id: orgId },
        createdBy: { user: { id: userId } },
      },
      relations: ['organization', 'createdBy', 'createdBy.user'],
    });
    if (!calendar) {
      throw new NotFoundException(
        'Calendar not found for the given organization or not created by the user',
      );
    }

    await this.calendarRepository.remove(calendar);

    return { message: 'Calendar deleted successfully' };
  }
}
