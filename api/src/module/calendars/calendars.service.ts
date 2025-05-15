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

@Injectable()
export class CalendarsService {
  constructor(
    @InjectRepository(Calendar)
    private calendarRepository: Repository<Calendar>,
    @InjectRepository(Organization)
    private organizationRepository: Repository<Organization>,
  ) {}

  async createCalendar(
    orgId: string,
    userId: string,
    name: string,
    description: string,
  ) {
    const organization = await this.organizationRepository.findOne({
      where: { id: orgId },
      relations: ['calendars', 'members', 'members.user'],
    });

    if (!organization) throw new NotFoundException('Organization not found');
    if (!organization.isMember(userId))
      throw new ForbiddenException('User is not a member');
    if (!organization.canCreateCalendar())
      throw new ForbiddenException('Calendar limit reached');

    const userOrg = organization.members.find(
      (member) => member.user.id === userId,
    );
    const newCalendar = this.calendarRepository.create({
      name,
      description,
      organization,
      createdBy: userOrg,
    });

    return await this.calendarRepository.save(newCalendar);
  }

  async getCalendars(orgId: string) {
    return await this.calendarRepository.find({
      where: { organization: { id: orgId } },
    });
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

  async deleteCalendar(orgId: string, calendarId: string) {
    const result = await this.calendarRepository.delete({
      id: calendarId,
      organization: { id: orgId },
    });

    if (result.affected === 0) {
      throw new NotFoundException(
        'Calendar not found for the given organization',
      );
    }

    return { message: 'Calendar deleted successfully' };
  }
}
