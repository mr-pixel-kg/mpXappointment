import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Calendar } from './entities/calendar.entity';
import { CreateCalendarDto } from './dto/create-calendar.dto';
import { UpdateCalendarDto } from './dto/update-calendar.dto';
import { Organization } from '@/modules/organizations/entities/organization.entity';
import { PaginateQuery, paginate, Paginated } from 'nestjs-paginate';
import {
  Contributor,
  ContributorRole,
} from '@/modules/calendars/entities/contributor.entity';
import { Membership } from '@/modules/memberships/entities/membership.entity';

@Injectable()
export class CalendarsService {
  constructor(
      @InjectRepository(Calendar)
      private readonly calendarRepository: Repository<Calendar>,

      @InjectRepository(Contributor)
      private readonly contributorRepository: Repository<Contributor>,
  ) {}

  async create(
      createCalendarDto: CreateCalendarDto,
      organizationId: string,
      membership: Membership,
  ): Promise<Calendar> {
    const calendar = this.calendarRepository.create({
      ...createCalendarDto,
      organization: { id: organizationId },
    });

    const savedCalendar = await this.calendarRepository.save(calendar);

    const contributor = this.contributorRepository.create({
      calendar: savedCalendar,
      membership,
      role: ContributorRole.CREATOR,
    });

    await this.contributorRepository.save(contributor);

    return this.calendarRepository.findOneOrFail({
      where: { id: savedCalendar.id },
      relations: ['contributors', 'contributors.membership'],
    });
  }

  async findAll(
      query: PaginateQuery,
      organization: Organization,
  ): Promise<Paginated<Calendar>> {
    return paginate(query, this.calendarRepository, {
      where: { organization: { id: organization.id } },
      relations: [
        'contributors',
        'contributors.membership.user',
        'contributors.membership.user.profilePicture'
      ],
      sortableColumns: ['id', 'name', 'createdAt', 'updatedAt'],
      searchableColumns: ['name'],
      defaultSortBy: [['createdAt', 'DESC']],
      nullSort: 'last',
    });
  }

  async findOneWithOrganization(calendarId: string): Promise<Calendar | null> {
    return this.calendarRepository.findOne({
      where: { id: calendarId },
      relations: ['organization'],
    });
  }

  async findOne(id: string, organization: Organization): Promise<Calendar> {
    const calendar = await this.calendarRepository.findOne({
      where: {
        id,
        organization: { id: organization.id },
      },
      relations: ['contributors', 'organization'],
    });

    if (!calendar) {
      throw new NotFoundException('Calendar not found');
    }

    return calendar;
  }

  async addContributor(
      calendarId: string,
      membership: Membership,
      role?: ContributorRole,
  ): Promise<Contributor> {
    const calendar = await this.calendarRepository.findOne({
      where: { id: calendarId },
    });
    if (!calendar) throw new NotFoundException('Calendar not found');

    const contributor = this.contributorRepository.create({
      calendar,
      membership,
      role,
    });

    return this.contributorRepository.save(contributor);
  }

  async update(
      id: string,
      updateCalendarDto: UpdateCalendarDto,
      organization: Organization,
  ): Promise<Calendar> {
    const calendar = await this.findOne(id, organization);

    Object.assign(calendar, updateCalendarDto);
    return this.calendarRepository.save(calendar);
  }

  async remove(id: string, organization: Organization): Promise<void> {
    const calendar = await this.findOne(id, organization);
    await this.calendarRepository.remove(calendar);
  }
}
