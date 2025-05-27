import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Calendar } from './entities/calendar.entity';
import { Organization } from '@/module/organizations/entities/organization.entity';
import { CreateCalendarDto } from '@/module/calendars/dto/create-calendar.dto';
import { User } from '@/module/users/entities/user.entity';
import { UpdateCalendarDto } from '@/module/calendars/dto/update-calendar.dto';
import { Membership } from '@/module/members/entities/membership.entity';
import { CalendarPfp } from '@/module/calendars/entities/calendar-pfp.entity';
import sharp from 'sharp';

@Injectable()
export class CalendarsService {
  constructor(
    @InjectRepository(Calendar)
    private calendarRepository: Repository<Calendar>,

    @InjectRepository(Organization)
    private organizationRepository: Repository<Organization>,

    @InjectRepository(CalendarPfp)
    private calendarPfpRepository: Repository<CalendarPfp>,

    @InjectRepository(Membership)
    private membershipRepository: Repository<Membership>,
  ) {}

  async createCalendar(
    organizationId: string,
    user: User,
    createCalendarDto: CreateCalendarDto,
  ) {
    const organization = await this.organizationRepository.findOne({
      where: { id: organizationId },
      relations: ['members', 'members.user'],
    });

    if (!organization) throw new NotFoundException('Organization not found');

    const userOrg = organization.members.find(
      (member) => member.user.id === user.id,
    );

    if (!userOrg)
      throw new ForbiddenException('User is not a member of organization');

    if (!organization.canCreateCalendar())
      throw new ForbiddenException(
        'Calendar limit reached for this organization',
      );

    const newCalendar = this.calendarRepository.create({
      ...createCalendarDto,
      organization,
      createdBy: userOrg,
    });

    const savedCalendar = await this.calendarRepository.save(newCalendar);

    return await this.calendarRepository.findOne({
      where: { id: savedCalendar.id },
      relations: ['organization', 'createdBy', 'createdBy.user'],
    });
  }

  async getCalendars(organization: Organization, user: User) {
    const membership = await this.membershipRepository.findOne({
      where: {
        user: { id: user.id },
        organization: { id: organization.id },
        isActive: true,
      },
    });

    if (!membership) {
      return [];
    }

    if (membership.role === 'admin') {
      return this.calendarRepository.find({
        where: { organization: { id: organization.id } },
        relations: ['createdBy', 'organization', 'createdBy.user.pfp', 'pfp', 'pfp.calendar.organization'],
      });
    } else {
      return this.calendarRepository.find({
        where: {
          organization: { id: organization.id },
          createdBy: { id: membership.id },
        },
        relations: ['createdBy', 'organization', 'pfp', 'pfp.calendar.organization'],
      });
    }
  }

  async findById(id: string): Promise<Calendar | null> {
    return this.calendarRepository.findOne({
      where: { id },
      relations: ['organization', 'createdBy', 'createdBy.user', 'pfp', 'pfp.calendar.organization'],
    });
  }

  async getCalendarById(
    orgId: string,
    calendarId: string,
  ): Promise<Calendar | null> {
    return this.calendarRepository.findOne({
      where: {
        id: calendarId,
        organization: { id: orgId },
      },
      relations: ['pfp', 'organization', 'pfp.calendar.organization'],
      select: {
        pfp: {
          id: true,
          mimeType: true,
          size: true,
          createdAt: true,
        },
      },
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

  async deleteCalendar(orgId: string, calendarId: string, userId: string) {
    const calendar = await this.calendarRepository.findOne({
      where: {
        id: calendarId,
        organization: { id: orgId },
      },
      relations: [
        'organization',
        'createdBy',
        'createdBy.user',
        'appointments',
      ],
    });

    if (!calendar) {
      throw new NotFoundException('Calendar not found');
    }

    const isCreator = calendar.createdBy?.user?.id === userId;

    if (!isCreator) {
      throw new ForbiddenException(
        'You do not have permission to delete this calendar',
      );
    }

    if (calendar.appointments && calendar.appointments.length > 0) {
      throw new ConflictException(
        'Cannot delete calendar with existing appointments. Please delete all appointments first.',
      );
    }

    await this.calendarRepository.remove(calendar);

    return { message: 'Calendar deleted successfully' };
  }

  async updateCalendarProfilePicture(
    calendarId: string,
    file: Express.Multer.File,
  ): Promise<Calendar | null> {
    const calendar = await this.calendarRepository.findOne({
      where: { id: calendarId },
      relations: ['pfp', 'organization'],
    });

    if (!calendar) {
      throw new NotFoundException('Calendar not found');
    }

    const processedBuffer = await sharp(file.buffer)
      .resize(500, 500, {
        fit: sharp.fit.cover,
        position: sharp.strategy.entropy,
      })
      .jpeg({ quality: 90 })
      .toBuffer();

    if (calendar.pfp) {
      await this.calendarPfpRepository.remove(calendar.pfp);
    }

    const newPfp = this.calendarPfpRepository.create({
      data: processedBuffer,
      mimeType: 'image/jpeg',
      originalName: file.originalname,
      size: processedBuffer.length,
      calendar,
    });

    await this.calendarPfpRepository.save(newPfp);

    return await this.calendarRepository.findOne({
      where: { id: calendarId },
      relations: ['pfp', 'pfp.calendar.organization'],
    });
  }

  async getCalendarProfilePicture(
    orgId: string,
    calendarId: string,
    pfpId: string,
  ): Promise<CalendarPfp | null | undefined> {
    return await this.calendarPfpRepository
      .createQueryBuilder('pfp')
      .innerJoin('pfp.calendar', 'calendar')
      .innerJoin('calendar.organization', 'organization')
      .where('calendar.id = :calendarId', { calendarId })
      .andWhere('organization.id = :orgId', { orgId })
      .andWhere('pfp.id = :pfpId', { pfpId })
      .select(['pfp.data', 'pfp.mimeType', 'pfp.size', 'pfp.createdAt'])
      .getOne();
  }
}
